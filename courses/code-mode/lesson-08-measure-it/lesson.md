# Lesson 8: Measure It and Know When to Skip It

Goal: Compare both modes on your own tasks and choose on purpose.

Format: question-led

## Problem
Teacher note: Tell it briefly. Question: "What should the team have done first?" Hint: how did they know it would help their agents? Answer: any guess near measuring is on track.

A team reads that Code Mode saves tokens and moves every agent to it. Later they find that two small agents, with two tools each, got slower and harder to debug.

What should they have done first?

## Concept
Teacher note: Link to their guess. Question: "An agent has 2 tools and each question needs one call. What do you pick to start? A) Code Mode, because it is newer B) normal tool calls, and measure C) both at once on every call D) neither". Hint: what would a program add here? Second question if wrong: "What is checked first in a comparison? A) speed B) the length of the code C) whether the answer is correct D) the model's name" (C). Answer: B.

Measure each task in both modes: **is the answer correct**, model calls, tokens and seconds. Run each more than once.

Normal calls fit a few tools and small results. Code Mode fits loops, big results and long tool lists.

## Code
Teacher note: Show the code, not the output. Question: "Which mode will win each task?" Then let them run it in a file they create themselves and say what they saw. Call next_stage only after they report the run. Hint: compare the averages. Answer: direct for one lookup, code for the sum.

The runs below are made up, to practise choosing. Each is (tokens, answer correct).

```python
RUNS = {
    "one lookup": {"direct": [(400, True), (420, True)],
                   "code": [(900, True), (950, True)]},
    "sum all orders": {"direct": [(21700, True), (22000, True)],
                       "code": [(800, True), (900, True)]},
}

def average(runs):
    return sum(tokens for tokens, ok in runs) / len(runs)

def choose(modes):
    return min(modes, key=lambda mode: average(modes[mode]))

for task, modes in RUNS.items():
    print(task, "->", choose(modes))
```

Expected output:

```text
one lookup -> direct
sum all orders -> code
```

## Break
Teacher note: The learner writes the filter. Question: "Which modes should be allowed to compete?" Hint: a mode with any wrong run is out. Answer: good = {m: r for m, r in modes.items() if all(ok for tokens, ok in r)}.

Second problem: a cheap wrong answer can win. Add this below your code and run it:

```python
cancelled = {"direct": [(3000, True), (3100, True)],
             "code": [(700, True), (200, False)]}

def choose_safe(modes):
    good = modes
    return min(good, key=lambda mode: average(good[mode]))

print("find cancelled ->", choose_safe(cancelled))
```

Expected output:

```text
find cancelled -> code
```

Rewrite 1 line so `good` keeps only the modes that were correct in every run.

## Wrap
Teacher note: Question: "In one line: how do you choose between the two modes?" Hint: what comes before cost? Answer: measure your own tasks, keep only correct modes, then take the cheaper one. This is the last lesson: after their answer, next_stage saves it; then say honestly in two sentences what they learned.

You compared the two ways, sandboxed the code, typed the tools, trimmed results and gated changes. With real tools, use a container for untrusted code.

In one line, how do you choose between the two modes?
