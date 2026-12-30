# Lesson 7: Portability

Goal: Make a skill work in agents that can do less, by saying what it needs and giving a fallback.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "The agent cannot run scripts and was told never to add. What would you change in the skill?" Hint: give it a second way. Answer: any guess that gives another way is on the right track.

Your expense skill says: "Run scripts/total.py. Never add the numbers yourself." A colleague loads it in an agent that cannot run scripts. It cannot obey both rules. It makes up a total, or it stops.

What would you change?

## Concept
Teacher note: Link to their guess. Question: "Which makes the skill degrade instead of fail? A) a longer description B) allowed-tools C) a fallback step: if you cannot run scripts, add by hand D) a second copy of the script". Hint: what should the agent do instead? Second question if wrong: "Where do you say the skill needs Python? A) in the name B) in the compatibility field C) in the licence D) nowhere" (B). Answer: C.

Agents differ: some cannot read files or run scripts. A portable skill has habits:

- **Say what you need** in the `compatibility` field (at most 500 characters).
- **Give a fallback** for when a need is missing.
- **Describe actions**, not one agent's tool names, and keep paths inside the skill folder.

## Code
Teacher note: Show the code, not the output. Question: "What will the three lines say?" Then they run it and report. Call next_stage only after the run. Hint: does this body offer another way? Answer: ok, will fail, degrades.

```python
def fit(body, can_run_scripts):
    if "scripts/" not in body or can_run_scripts:
        return "ok"
    return "degrades" if "If you cannot run scripts" in body else "will fail"

strict = "Run scripts/total.py. Never add the numbers yourself."
kind = strict.replace("Never add the numbers yourself.",
                      "If you cannot run scripts, add them by hand.")

print(fit(strict, can_run_scripts=True))
print(fit(strict, can_run_scripts=False))
print(fit(kind, can_run_scripts=False))
```

Expected output:

```text
ok
will fail
degrades
```

## Break
Teacher note: The learner edits the SKILL.md text; you do not. Question: "Which two lines will you write?" Hint: one belongs above the second --- line, one in the body. Answer: compatibility: Needs Python 3 to run scripts. and If you cannot run scripts, add the numbers by hand and check the total.

This SKILL.md is silent about what it needs and has no second way. Add this below your code and run it:

```python
skill = """---
name: expense-report
description: Builds an expense report. Use for receipts.
---
Run scripts/total.py and copy its numbers."""

top, body = skill.split("---")[1:]
print("says what it needs:", "compatibility:" in top)
print("without scripts:", fit(body, can_run_scripts=False))
```

Expected output:

```text
says what it needs: False
without scripts: will fail
```

Write 2 lines, one in the frontmatter and one in the body, until it prints `True` and `degrades`.

## Wrap
Teacher note: Question: "In one line: why does a portable skill need a fallback?" Hint: what happened without one? Answer: without it, an agent that lacks an ability fails or makes something up.

A checker can see that a fallback is written. It cannot prove that it works: for that, run the skill in an agent that really cannot run scripts.

In one line, why does a skill need a fallback?

Next, in "Trust and Sharing": what if the skill was written by someone you do not know?
