# Lesson 3: Descriptions That Trigger

Goal: Write a description that gets your skill picked at the right time, and test it.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "The instructions are excellent. Why might the agent ignore them?" Hint: what does the agent see before it opens a skill? Answer: it only sees the name and description.

A team writes a skill for release notes. The instructions inside are excellent. The description says only: "Helps with documents." A user asks, "Turn these commits into a changelog." The agent does not load the skill.

Why not, and what would you change?

## Concept
Teacher note: Link to their guess. Question: "Which description is best? A) Helps with documents. B) A very good and useful skill. C) Writes release notes from git commits. Use when the user wants a changelog. D) Handles all writing tasks." Hint: what would the user type? Second question if wrong: "What is missing from 'Formats dates.'? A) a licence B) when to use it C) a script D) a longer name" (B). Answer: C.

At the start the model sees only the **name** and **description** of each skill. The description decides if your skill is used. A good one says:

- **what** it does,
- **when** to use it,
- with the **words users really say**, such as "changelog" or "what changed".

## Code
Teacher note: Show the code, not the output. Say clearly that word counting is a stand-in: a real model decides by meaning. Question: "Which skill will it pick each time?" Then they run it and report. Call next_stage only after the run. Hint: count the shared words. Answer: none, then release-notes.

You test a description with real requests. This stand-in picks the skill that shares the most words with the request.

```python
import re

def words(text):
    return set(re.findall(r"[a-z]+", text.lower()))

def pick(request, skills):
    scores = {n: len(words(request) & words(d)) for n, d in skills.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] >= 2 else "none"

ask = "Turn these commits into a changelog"
print(pick(ask, {"release-notes": "Helps with documents."}))
print(pick(ask, {"release-notes": "Writes a changelog from git commits."}))
```

Expected output:

```text
none
release-notes
```

## Break
Teacher note: The learner rewrites the helper description; you do not. Question: "How would you stop helper from taking this request?" Hint: a skill should only claim its own job. Answer: give helper a narrow description, for example "helper": "Fixes spelling in emails."

A description can also be too broad. Then the skill is loaded for jobs it cannot do, and it fights with the good one. So test requests that should not pick a skill too.

Add this below your code and run it:

```python
skills = {
    "helper": "Helps with git commits, a changelog, dinner plans and things to cook tonight.",
    "release-notes": "Writes a changelog from git commits.",
}
print(pick(ask, skills))
print(pick("What should I cook for dinner tonight?", skills))
```

Expected output:

```text
helper
helper
```

Fix it by rewriting 1 line, the `helper` description, so the output is `release-notes` and then `none`.

## Wrap
Teacher note: Question: "In one line: why do you test with requests that should pick nothing?" Hint: what went wrong with helper? Answer: a broad description takes jobs it cannot do, and only such requests show that.

A real model can choose differently from one run to the next, so one test is a clue, not a proof.

In one line, why test requests that should pick no skill?

Next, in "Writing the Instructions": the skill is picked, but its instructions change nothing.
