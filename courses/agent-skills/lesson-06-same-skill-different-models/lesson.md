# Lesson 6: Same Skill, Different Models

Goal: Compare models fairly with plain code, and make a skill clearer when a model misses.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "Nobody changed the skill. What would you do to find out what is wrong?" Hint: what did change? Answer: the model changed; test the skill on each one.

A developer writes a skill and tests it on one model. It works every time. A colleague uses the same skill with another model. The skill loads, but the model skips the script, adds the numbers by itself and gets one wrong.

How would you find out what is wrong?

## Concept
Teacher note: Link to their guess. Question: "What is a fair way to compare two models? A) different requests for each B) ask one model to grade the other C) the same requests, scored by plain code D) one try each with whatever settings". Hint: change only one thing. Second question if wrong: "A model passes once. What do you know? A) it always passes B) one run is a clue, not a proof C) it is the best D) nothing can be tested" (B). Answer: C.

A skill is only text, and models differ in three places: **choosing** the skill, **following** its instructions, and **using tools** such as running a script.

Compare them with the same requests and settings, score with plain code, and run more than once.

## Code
Teacher note: Show the code, not the output. Say that both runs are made-up examples, not real models. Question: "Which runs pass?" Then they run it and report. Call next_stage only after the run. Hint: all three checks must be true. Answer: model-a True, model-b False.

The runs below are made up, so you can see the scoring without an API key.

```python
runs = {
    "model-a": {"loaded": True, "ran_script": True, "answer": "Total 473.50"},
    "model-b": {"loaded": True, "ran_script": False, "answer": "Total 472.50"},
}

def passed(run):
    return run["loaded"] and run["ran_script"] and "473.50" in run["answer"]

for name, run in runs.items():
    print(name, passed(run))
```

Expected output:

```text
model-a True
model-b False
```

## Break
Teacher note: The learner writes the body line; you do not. Say the check is a stand-in: only a new run on the real model proves it. Question: "How will you write this so it cannot be read as optional?" Hint: start with the action, and say what not to do. Answer: "Run scripts/total.py and copy its numbers. Never add them yourself."

You find the line that model-b read: it makes the script sound optional. When a model misses, you can make the skill clearer, or accept that this model does not fit the job.

Add this below your code and run it:

```python
line = "You can use scripts/total.py if you like."

def firm(text):
    return text.startswith("Run scripts/total.py") and "Never add" in text

print("firm:", firm(line))
```

Expected output:

```text
firm: False
```

Rewrite `line` as a direct order that also says what not to do.

## Wrap
Teacher note: Question: "In one line: why test a skill on every model you plan to use?" Hint: what did the second model do? Answer: each model chooses, follows and uses tools differently, so a pass on one says little about another.

Your checker liking the new line proves nothing about a real model. Only running it again does.

In one line, why test a skill on every model you plan to use?

Next, in "Portability": the agent cannot run your script at all.
