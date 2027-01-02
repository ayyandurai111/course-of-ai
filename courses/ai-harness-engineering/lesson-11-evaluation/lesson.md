# Lesson 11: Evaluation, Observability, and Debugging

Goal: Measure whether your agent works, see what it did, and find out why it fails.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer adds one line to her agent's system prompt: "Keep answers short." A few days later users say the agent gives worse answers. Nobody can say when it started, or why. She has no tests to rerun and no record to read.

Teacher note (question): Answers got worse and nobody knows when. What would have helped? A) A few test questions run after every change B) Waiting for more complaints C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): A small set of test tasks, run after every change, plus a record of each step.

## Concept

A **task** is one test: an input and a rule for success. A **trial** is one run of a task. A **grader** is the logic that decides pass or fail. A code-based grader checks something exact, such as "did the agent call a certain tool". It is fast and cheap. Run your tasks after every change.

Here the "short answers" line had made the agent skip reading files, so it answered from guesses.

A trial is one run of a task, and because results vary, you run each task several times. The transcript is everything the agent said and did, and the outcome is the final state of the world.

**Writing a task, a grader and a trace.** To catch the "short answers" damage, write each test as data: an input and a rule.

    tasks = [{"input": "What is in main.py?", "must_call": "read_file"}]

Suppose `run_agent(text)` is your loop, changed to return the answer and a list of the tool names it used:

    for task in tasks:
        passed = 0
        for trial in range(3):
            answer, used = run_agent(task["input"])
            passed += task["must_call"] in used
        print(passed, "of 3:", task["input"])

A **trace** can be a file with one JSON line per step. Call this after each model call, with `reply` being the whole answer from `create`:

    def trace(step, reply, seconds):
        msg = reply.choices[0].message
        row = {"step": step, "tokens": reply.usage.total_tokens,
               "tools": [c.function.name for c in msg.tool_calls or []],
               "seconds": round(seconds, 2)}
        with open("trace.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(row) + "\n")

Measure `seconds` with `time.perf_counter()` before and after the call. Also record tool inputs and result sizes. Keep secrets out of the file.

### Go deeper (only if the learner asks)
A normal function test gives an input and checks one output. An agent is different in three ways. It takes many steps, so there are many places to go wrong. Its results change from run to run, so one success proves little. And "correct" often has several parts: the final answer, the actions taken, and what was left behind.

The difference between transcript and outcome matters. An agent can say "I fixed the bug" in its transcript while the tests still fail in the outcome. Grade the outcome when you can, then read transcripts to see how the agent got there.

There are three kinds of graders. A **code-based grader** checks something exact: does the answer contain "Friday", did the agent call a certain tool, did it finish in under five steps. It is fast, cheap and always gives the same verdict, but it is brittle for open-ended answers. A **model-based grader** asks a model to judge the answer against a rubric. It handles open-ended work but must be checked against human judgment. A **human grader** is the most trusted and the slowest, mainly used to check model graders. Start with code-based graders.

You cannot debug what you cannot see. The tool is a **trace**: a record of every step, with the model calls, the tool calls, their inputs and the size of the results. A good trace answers fast: which tools in what order, how many tokens per step, which result was huge, did the agent repeat itself, where did the time go?

Teacher note (question): An agent says "I fixed the bug" but the tests still fail. What should the grader trust? A) The outcome: the real final state B) The agent's own summary C) The length of the answer D) How confident it sounds
Teacher note (hint): One is a claim, one is a fact. Then ask instead: "What would you check yourself before believing 'I fixed it'?"
Teacher note (answer): A. Grade the outcome when you can.

## Code

A real test run: two system prompts, three trials each. The grader checks whether the agent looked before answering.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

def tool(name, description, *inputs):
    return {"type": "function", "function": {
        "name": name, "description": description,
        "parameters": {"type": "object", "required": list(inputs),
                       "properties": {i: {"type": "string"} for i in inputs}}}}

tools = [tool("list_files", "List the files in the project folder.")]

def agent(system):
    msg = ask([{"role": "system", "content": system},
               {"role": "user", "content": "How many files are in my project?"}],
              tools=tools)
    return [c.function.name for c in msg.tool_calls or []]

def grade(used):
    return "list_files" in used            # did it look before answering?

for system in ["Use tools to find facts.",
               "Answer at once with a number. Never use tools."]:
    passed = sum(grade(agent(system)) for trial in range(3))
    print(f"{passed}/3 passed:", system)
```

How to read it:

- `agent` returns the names of the tools the model asked for.
- `grade` passes a trial only if the model asked to list the files.
- Each system prompt gets three trials, because runs differ.

To grade the outcome (did the tests really pass?), let your program run them:

    done = subprocess.run([sys.executable, "-m", "unittest"],
                          cwd="project", capture_output=True,
                          text=True, timeout=60)
    passed = done.returncode == 0

`returncode` 0 means success. `done.stderr` holds the test report. A run longer than `timeout` seconds raises `subprocess.TimeoutExpired`. Give each trial a fresh copy of the folder (`shutil.copytree`), so one trial cannot help the next.

A model-based grader is one more call with a rubric:

    verdict = ask([{"role": "user", "content":
        "Rubric: the answer names the file and the function.\n"
        f"Answer: {answer}\nReply PASS or FAIL only."}]).content
    passed = (verdict or "").strip().upper().startswith("PASS")

Check some of its verdicts by hand. For the two numbers in the last part of this lesson: with success chance `p` per run and `k` runs, pass@k is `1 - (1 - p) ** k` and pass^k is `p ** k`.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
3/3 passed: Use tools to find facts.
0/3 passed: Answer at once with a number. Never use tools.
```

Teacher note (question): Which prompt will pass more trials?
Teacher note (hint): One prompt forbids tools.
Teacher note (answer): The first. The second tells the model not to look.

## Wrap

You can now measure your agent and find out why it fails. Next, "Skills": know-how in small folders that the agent loads only when a task matches.

### Go deeper (only if the learner asks)
Because agents are not the same every time, one run tells you little. Two numbers help. **pass@k** is the chance that at least one of k runs succeeds. It measures what the agent can do, and matters when a retry is cheap. **pass^k** is the chance that all k runs succeed. It measures reliability, and matters when users expect it to work every time.

Take an agent that succeeds 90% of the time on each run. Over ten runs it almost surely succeeds at least once, but the chance that it succeeds every time is only about 35%, if the runs are independent. A "90% agent" sounds good until a user depends on it ten times.

Anthropic separates two kinds of suites. **Capability evals** are hard tasks with a low pass rate; they show where the agent is weak and give you something to climb. **Regression evals** are tasks the agent already passes and should stay near 100%; they tell you when a change broke something that worked. A task you fixed once should move into the regression suite so it cannot silently break again.

Two cautions. Write tasks that are unambiguous, so two experts would give the same verdict. And do not tune your prompts until your ten tasks pass and then stop, because that fits the agent to the tests. Keep a few tasks aside that you never tune against. No single method catches everything. Anthropic compares it to slices of Swiss cheese: each layer has holes, but the holes rarely line up.

When a run goes wrong, work in a fixed order. First **reproduce** it: run it again and see whether it fails again, and how often. Second, **read the trace** from the start and find the first step that looks wrong. Third, **name the failure**, because most failures fall into a few groups, and each points at one part of the harness:

- Picks the wrong tool, or sends strange input: unclear tool name or description ("Tool Design").
- Repeats the same call again and again: no stop rule, or a result the model cannot understand (the lessons The Agent Loop and Tool Design).
- Good at first, worse later in a long run: context full of old results ("Context Engineering").
- Forgets a decision from an earlier run: nothing saved, or notes cut off ("Memory and State").
- Splits a job badly, or helpers return little: vague tasks for helpers ("Multi-Agent").
- Does something it should not, or cannot do what it should: fence or gate too loose or too tight ("Safety and Sandboxing").

Only after you rule these out should you blame the model. And when you find the cause, turn the failure into a new test task so it stays fixed.

Teacher note (question): In one line: why is one successful run not enough?
Teacher note (hint): Would the same run succeed again?
Teacher note (answer): Results vary from run to run, so one success says little about reliability.
