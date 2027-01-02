# Lesson 8: Measure It and Know When to Skip It

Goal: Compare both modes on your own tasks and choose on purpose.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "What should the team have done first? A) moved one agent at a time, without checking B) tried both ways on their own tasks and compared C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; B is the idea we build.

A team reads that Code Mode saves tokens and moves every agent to it. Later they find that two small agents, with two tools each, got slower and harder to debug.

What should they have done first?

## Concept
Teacher note: Link to their guess. Question: "An agent has 2 tools and each question needs one call. What do you pick to start? A) Code Mode, because it is newer B) normal tool calls, and measure C) both at once on every call". Hint: what would a program add here? Second question if wrong: "What is checked first in a comparison? A) speed B) the length of the code C) whether the answer is correct" (C). Answer: B.

Measure each task in both modes: **is the answer correct**, model calls, tokens and seconds. Run each more than once.

    one task -> direct runs  -> correct? cost?
             -> code runs    -> correct? cost?  -> keep the correct ones, take the cheaper

Normal calls fit a few tools and small results. Code Mode fits loops, big results and long tool lists.

### How to build it: record each run
To compare two modes, your program has to write down each run. The sample records size and correctness. Here is how to get the rest.

**Tokens and seconds.** `chat` returns only the message, so keep the whole reply. `reply.usage` holds the token counts:

    import time

    def measured(task):
        start = time.perf_counter()
        reply = client.chat.completions.create(
            model=MODEL, max_tokens=1000,
            messages=[{"role": "user", "content": task}],
            extra_body={"chat_template_kwargs": {"enable_thinking": False}})
        seconds = time.perf_counter() - start
        u = reply.usage
        tokens = u.prompt_tokens + u.completion_tokens if u else None
        return reply.choices[0].message.content, tokens, seconds

Each `create` is one model call; in a tool loop, add 1 each time.

**Choose only among correct modes.** This keeps a mode only if all its runs were right, then takes the smallest. `min` with `key=` compares the modes by their average size:

    def choose_correct(results):
        good = [m for m, runs in results.items()
                if all(ok for size, ok in runs)]
        if not good:
            return "neither"
        return min(good, key=lambda m: average(results[m]))

**The code run.** Here the guard uses `mode="eval"`: the program must be one expression, and `eval` returns its value. A refused or broken program leaves `stdout` empty, so it counts as wrong. To record why, keep the whole result of `subprocess.run` and read `returncode` and `stderr`. A run over 5 seconds raises `subprocess.TimeoutExpired`, which the sample does not catch.

`str(TRUTH) in ...` also accepts a long reply that only mentions the number. For a stricter check, compare the whole answer after `strip()`.

### Go deeper (only if the learner asks)
**Decide what correct means first.** Work the right answer out with plain code, as `TRUTH` does, before looking at any model answer.

**What to record for each run**
- Correct or not.
- Number of model calls.
- Input and output tokens. The API reply reports them in `usage`.
- Seconds from start to end.
- The failure type: wrong answer, program error or refused code.

**Compare fairly.** Same task, same model, same settings. Run each mode several times, because one run can be lucky. Use easy and hard tasks from your own work.

**Read the result in order.** First correctness, then cost. A cheap wrong answer has no value. The small `choose` function in the sample compares size only, so check the correct flags before you trust its pick.

**Typical fit**
- Normal tool calling: one or two calls, small results, each step needs the model's judgment.
- Code Mode: loops, many rows, big results, arithmetic, long tool lists.

**Skip Code Mode** when you cannot run code safely, when the task is small, or when a person must approve every step anyway. You can also mix them: normal calls for actions, code for reading and adding.

## Code
Teacher note: Show the code, not the output. Question: "Which mode sends the orders to the model, and so which will use more characters?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: look at what is added to `task` in each branch. Answer: direct puts all 120 orders into the message, so it is far bigger; whether each answer is correct must be seen from the run.

A real model answers the same task both ways, twice each. Here we measure only correctness and characters (characters are not tokens, but they grow the same way).

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.
In this course, the full steps are under "Setup (once)" in lesson 2, "The Cost of One-by-One Tool Calls".

```python
import json, os, re, subprocess, sys
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

orders = [{"status": "cancelled" if i % 5 == 0 else "delivered", "total": i}
          for i in range(120)]
TRUTH = sum(o["total"] for o in orders)

GUARD = """
import ast, json, sys
job = json.load(sys.stdin)
tree = ast.parse(job["code"], mode="eval")
for n in ast.walk(tree):
    if isinstance(n, ast.Attribute) or isinstance(n, ast.Name) and n.id.startswith("_"):
        sys.exit("refused")
safe = {"__builtins__": {"sum": sum, "len": len}, "orders": job["orders"]}
print(eval(compile(tree, "model", "eval"), safe))
"""

def run(mode):
    task = "What is the sum of all order totals? "
    if mode == "direct":
        task += "Answer with the number. Orders: " + json.dumps(orders)
    else:
        task += ("Write one Python expression over the list `orders` of dicts with "
                 "a total key. Use only sum. Code only.")
    reply = chat([{"role": "user", "content": task}]).content
    answer = reply
    if mode == "code":
        program = re.sub(r"```\w*", "", reply).strip()
        answer = subprocess.run([sys.executable, "-I", "-c", GUARD], env={}, timeout=5,
                                input=json.dumps({"code": program, "orders": orders}),
                                capture_output=True, text=True).stdout
    correct = str(TRUTH) in answer.replace(",", "")
    return (len(task) + len(reply), correct)  # characters, and was it right

def average(runs):
    return sum(size for size, ok in runs) / len(runs)

def choose(modes):
    return min(modes, key=lambda mode: average(modes[mode]))

results = {mode: [run(mode), run(mode)] for mode in ("direct", "code")}
for mode, runs in results.items():
    print(mode, "runs (characters, correct):", runs)
print("sum all orders ->", choose(results))
```

How to read it:

- `TRUTH` is worked out by plain code, and the model never sees it.
- In `direct` the whole order list is written into the message.
- In `code` the model writes one expression; a small separate process checks and runs it.
- `choose` picks the mode with the smallest average size.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
direct runs (characters, correct): [(4643, True), (4643, True)]
code runs (characters, correct): [(170, True), (170, True)]
sum all orders -> code
```

## Wrap
Teacher note: Question: "In your own words: how do you choose between the two modes?" Hint: what comes before cost? Answer: measure your own tasks, keep only correct modes, then take the cheaper one. This is the last lesson: after their answer, next_stage saves it; then say honestly in two sentences what they learned.

You compared the two ways, sandboxed the code, typed the tools, trimmed results and gated changes. With real tools, use a container for untrusted code.

In your own words, how do you choose between the two modes?
