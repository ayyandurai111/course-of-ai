# Lesson 15: Self-Checking: Look Before You Hand Over

Goal: Make your agent check its answer against what it really saw, and fix it before the person reads it.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

An agent answers: "The retry limit is set in settings.py, line 12." Short and calm. The person opens the folder and there is no settings.py. The agent never opened that file. It guessed, and it sounded sure.

Teacher note (question): The agent named a file it never opened. What could catch that? A) Compare the answer with the files it really saw B) Trust a confident answer C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Use plain code: compare the file names in the answer with the files the agent really saw.

## Concept

It names a file and a line, but the agent never opened that file.

A model that wrote an answer is a poor judge of that answer. A good check looks at something outside the model. Check with the cheapest tool that can really find the mistake: first plain code, then a second model call, then a person.

**Writing the checks.** To catch the invented `settings.py`, first record what the agent really saw. In your agent loop, after a successful read: `seen.add(args["path"])`, with `seen = set()` before the loop.

Then pull the names out of the answer with a **regular expression**, a pattern for text. In `r"\w+\.py"`, `\w+` means one or more letters, digits or `_`, and `\.py` means the text ".py".

    wrong = [n for n in re.findall(r"\w+\.py", answer) if n not in seen]

Other plain-code checks are just as short. Does a file exist? `os.path.exists(path)`. Is the text valid JSON with the field you need?

    def valid(answer):
        try:
            return "total" in json.loads(answer)
        except (json.JSONDecodeError, TypeError):
            return False

A second model call gets a fresh list with only the evidence and the answer:

    verdict = ask([{"role": "user", "content":
        f"Evidence:\n{evidence}\nAnswer:\n{answer}\n"
        "Is every claim supported? Reply YES or NO with a reason."}]).content

### Go deeper (only if the learner asks)
**1. Plain code.** Does the file exist? Do the tests pass? Is the JSON valid? These checks are cheap, fast and certain. Use them first.

**2. A second model call.** A checker with a fresh context reads the answer and the evidence and says if the answer is supported. It can catch more, but it costs money and it can also be wrong. ("Evaluation, Observability, and Debugging" showed how judges can fail.)

**3. A person.** The slowest and the most trusted. Use it for risky actions.

**Check with the cheapest tool that can really find the mistake.**

**What to check for common jobs**
- Code: the tests run and pass.
- Data: the output parses, and required fields exist.
- Claims about files: each named file was really read.
- Numbers: recompute totals in code.

**Give useful feedback.** Say what is wrong and what the model did see, not only "try again".

**Always set a limit.** After the last try, say that the check failed. Do not pass the answer on as if it were correct.

**Know what the check misses.** The sample checks file names only. An answer can name a real file and still state the wrong value.

Teacher note (question): What is the best first check for a file name in an answer? A) Plain code: was this name seen in a tool result? B) Ask the model "are you sure?" C) Make the answer shorter D) Ask a person to read every answer
Teacher note (hint): Which is cheap and certain? Then ask instead: "Do you need a model to tell whether a name is in a list?"
Teacher note (answer): A. Plain code is cheap, fast and certain for this.

## Code

A real model answers from two files it was shown, and plain code checks the file names in its answer.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os, re
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

seen = {"helpers.py": "def price(cents): return cents / 100",
        "main.py": "RETRY_LIMIT = 3"}
context = "\n".join(f"{name}: {code}" for name, code in seen.items())
messages = [{"role": "user", "content": context +
             "\nWhich file sets the retry limit? Answer in one line."}]

def check(answer):                         # plain code, outside the model
    return [n for n in re.findall(r"\w+\.py", answer) if n not in seen]

for attempt in range(3):                   # limit
    answer = ask(messages).content
    wrong = check(answer)
    print("answer:", answer)
    print("files never seen:", wrong)
    if not wrong:
        break
    messages += [{"role": "assistant", "content": answer},
                 {"role": "user", "content": f"You never saw {wrong}. Fix it."}]
```

How to read it:

- `seen` is the files the model was really shown.
- `check` finds file names in the answer that are not in `seen`.
- A complaint goes back as a new message, for at most 3 attempts.

In your own agent, handle the case where every try fails. A `for` loop can have an `else` part, which runs only if the loop ended without `break`:

    for attempt in range(3):
        answer = ask(messages).content
        wrong = check(answer)
        if not wrong:
            break
        messages += [{"role": "assistant", "content": answer},
                     {"role": "user", "content": f"You never saw {wrong}."}]
    else:
        answer = "Check failed, do not trust this: " + answer

Also note that the pattern matches only `.py` names, and not folders.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
answer: RETRY_LIMIT is set in main.py.
files never seen: []
```

Teacher note (question): What makes `check` complain?
Teacher note (hint): Look at `seen`.
Teacher note (answer): A file name in the answer that the agent never saw.

## Wrap

A check is only as good as what it checks: this one finds invented file names, not a wrong claim about a real file. Next, "Streaming": what the person sees while the agent works.

### Go deeper (only if the learner asks)
When a check fails, the agent should not just give up. Send the answer back with the exact problem, and let it fix the answer. But set a limit. An agent that is sent back without a limit can argue forever.

Teacher note (question): In one line: why check against tool results instead of asking the model?
Teacher note (hint): Where did the wrong answer come from?
Teacher note (answer): The model that guessed will likely confirm its guess; the tool results are outside evidence.
