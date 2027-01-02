# Lesson 17: Production, Deployment, and the Future

Goal: Make the agent safe to run for other people while you are not watching.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer puts her agent on a server for her team. In the first week, one job crashes at step thirty and loses all its work. She has to pay for those steps again.

Teacher note (question): A long job crashes near the end. What would you want? A) It continues from where it stopped B) It starts again from the beginning C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Save the progress after every step, and load it when the job restarts.

## Concept

Her harness was built for one person at a keyboard, and now nobody is watching. After every step, save the messages list to a file.

The answer is a **checkpoint**: after every step, save the progress to a file. If the job stops, start it again with the same id, load the file, and continue. Write the new file in one move so a crash mid-write cannot leave half a file.

Note that a crash can happen after a tool ran but before the checkpoint was saved, so the tool may run again after the restart.

**Writing the checkpoint.** Her job can resume only if the file holds the whole messages list, under the job's own id. It is the "write a temporary file, then replace" move from "Memory and State".

    path = f"job-{job_id}.json"
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            messages = json.load(f)
    else:
        messages = [{"role": "user", "content": goal}]

After each step:

    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(messages, f)
    os.replace(path + ".tmp", path)

JSON holds only plain data, so add the model's answer as `msg.model_dump(exclude_none=True)`. Save when every tool request has its result. Take `job_id` from `sys.argv[1]` and allow only letters, digits and `-`, so it cannot point outside your folder.

### Go deeper (only if the learner asks)
Five things change when nobody is watching. Failures become normal, because networks drop and providers get busy. Jobs get long, so they must survive a crash. Many people use the agent at once. Costs add up, and nobody notices until the bill arrives. And there is no person to click "allow", so the safety rules from "Safety and Sandboxing" must work alone.

When your agent runs a long time, some model calls will fail. Most failures are temporary, and the `openai` package already helps: by default it retries connection errors, rate limits and server errors twice, waits longer each time, and respects the `retry-after` header when the server sends one.

Two kinds of error look alike but need different handling. A **429** means your account hit a limit (in Python, `openai.RateLimitError`). A **5xx** error, such as 500, 502 or 503, means the provider has a problem or is busy for everyone (`openai.InternalServerError`, used for any status 500 or above). For a 429, wait for the time the server gives you. For a 5xx, back off and try again later. If a 429 has no retry-after and keeps coming, stop retrying and tell someone.

Retries have three traps. They multiply: if your own code also retries, you get the SDK's tries times yours. They add up in time: a sixty-second timeout and four retries can keep a user waiting for minutes. And they can repeat actions: if a request times out after the server did the work, a retry does it twice. That is how the customer got two messages. The fix is to make your tools **safe to repeat**, meaning the same call twice has the same effect as once. Reading a file is safe to repeat. "Send a message" is not, unless you give it a unique key and check the key first.

**Cost is a design choice.** Give every run a budget and stop it when it has read too many tokens. Use the cheapest setup that works: caching ("Context Engineering"), and a smaller model for simple steps such as helper tasks. If your provider has a batch service, send work that can wait to it. Some providers process such requests later at a lower price, which suits offline test runs like the "Evaluation" lesson's. With a free tier the price is zero, but a budget still matters: a run that makes too many calls hits the rate limit and slows down every other job.

**Many users at once.** You need a queue, so a burst of work does not turn into a burst of failed requests; a limit on how many jobs run at once, to stay under rate limits; and separation: each user's files, notes and traces kept apart. A shared notes file ("Memory and State") that mixes two users' information is a privacy failure, and a path fence ("Safety and Sandboxing") that lets one user read another's folder is a security failure.

**Show people what is happening.** A user who stares at a blank screen for two minutes will think the agent is broken. Show progress (see "Streaming"), let people cancel, and explain approvals in plain words, not raw JSON. Keep the trace from "Evaluation".

Teacher note (question): A job of fifty steps crashes at step thirty and has checkpoints. What happens on restart? A) It starts from step one B) It continues from the saved progress C) It is lost for ever D) The model remembers it
Teacher note (hint): What did the job write down? Then ask instead: "Does the model keep anything between calls?"
Teacher note (answer): B. It loads the checkpoint and continues.

## Code

A real job with three model calls and a checkpoint. It crashes on purpose, then runs again.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import json, os, tempfile
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

path = os.path.join(tempfile.mkdtemp(), "job.json")
jobs = ["refund", "password reset", "late parcel"]

def run(crash_at=None):
    done = json.load(open(path)) if os.path.exists(path) else []
    print("starting at step", len(done) + 1)
    for step in range(len(done), len(jobs)):
        if step + 1 == crash_at:
            return print("crash at step", step + 1)
        done.append(ask([{"role": "user", "content":
                          f"One line reply to a {jobs[step]} request."}]).content)
        with open(path + ".tmp", "w") as f:
            json.dump(done, f)
        os.replace(path + ".tmp", path)    # checkpoint in one move
        print("saved step", step + 1)

run(crash_at=3)
run()
```

How to read it:

- `done` is loaded from the checkpoint file, so finished steps are skipped.
- `crash_at` stops the run on purpose.
- Each result is written to a temporary file, then moved over the old one in one step.
- `run` is called twice, like a restart after a crash.

To run your own agent for others, add these. **Retries and timeout** are set on the client, and the sample keeps the defaults:

    client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                    api_key=os.environ["NVIDIA_API_KEY"],
                    max_retries=3, timeout=60)

When the retries are used up, catch the error:

    try:
        msg = ask(messages)
    except openai.RateLimitError as e:
        wait = e.response.headers.get("retry-after")
        sys.exit(f"rate limited, retry after: {wait}")
    except openai.InternalServerError:
        sys.exit("provider busy, run this job again later")

`import openai` for these names. The checkpoint means a later run continues.

**Budget:** add `reply.usage.total_tokens` after each call, and stop when the total passes your limit.

**Safe to repeat:** give each send a key, and check it first:

    key = f"{job_id}-{step}"
    if key not in sent:
        send_message(text)
        sent.add(key)

Save `sent` in your checkpoint. A crash between the two lines can still send twice, unless the receiving service also checks the key.

**Many users:** give each user a folder, and limit jobs with `ThreadPoolExecutor(max_workers=2)`, whose waiting line is your queue. On a server, set the API key in the server's environment settings, never in a file.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
starting at step 1
saved step 1
saved step 2
crash at step 3
starting at step 3
saved step 3
```

Teacher note (question): At which step does the second run start, and which model calls are not repeated?
Teacher note (hint): Two steps were saved.
Teacher note (answer): At step 3; steps 1 and 2 are not paid for again.

## Wrap

This is the last lesson. You have seen the loop, tools, context, prompts, memory, helpers, safety, tests, skills, hooks, checks, streaming and production. The best next step is to build your own agent for a job that matters to you: start simple, and add a part only when a real failure shows you need it.

### Go deeper (only if the learner asks)
Use this list before you let other people use an agent:

1. Every tool is safe to repeat, or checks a unique key first.
2. Every run has a step limit, a token budget and a timeout.
3. Retries are set in one place, and you know the worst-case waiting time.
4. Long jobs save checkpoints and can resume.
5. Each user's files and notes are kept apart.
6. Risky actions are denied, or approved by a person who can see what they are approving.
7. Every run leaves a trace, and someone reads a few traces every week.
8. Your tests run before every change to a prompt, a tool, a skill or a model, and the model's retirement date is in your calendar.
9. Only skills that a person has read and approved are loaded, and a changed skill is not trusted until it is approved again.
10. Rules that must always hold are hooks, not lines in the prompt, and answers are checked before they are handed over.

Standards are moving to neutral homes. In December 2025 the Linux Foundation formed the Agentic AI Foundation, and Anthropic's MCP, Block's goose and OpenAI's AGENTS.md were given to it. That is a good sign that the plugs from "MCP" will last, even though the details will keep changing.

Models will keep improving, and that will change your harness. Anthropic's engineers have pointed out that a harness encodes beliefs about what the model cannot do on its own, and those beliefs go out of date. So expect to delete code, not only add it. Revisit your prompts, helpers and checks each time you move to a new model and ask whether each is still needed. Your tests from "Evaluation" make that safe.

Teacher note (question): In one line: why save progress after every step?
Teacher note (hint): What happens if the job stops halfway?
Teacher note (answer): A restarted job can load the file and continue instead of starting again.
