# Lesson 5: Loading in Layers, and Scripts

Goal: Know the three levels of a skill, and when to hand exact work to a script.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "Forty skills, all in the prompt. What would you change?" Hint: does one request need all forty? Answer: any guess is fine.

A team has forty skills. It puts the full text of every skill in the prompt. The agent becomes slow and expensive, and it starts to mix up the instructions of different skills.

What would you change?

## Concept
Teacher note: Link to their guess. Question: "When is a file in references/ read? A) always B) when the skill body asks for it C) when the agent starts D) every time any skill loads". Hint: it can be long because it usually costs nothing. Second question if wrong: "Which part is always in the prompt? A) the body B) the scripts C) the name and description D) the reference files" (C). Answer: B.

The fix is called **progressive disclosure**. A skill has three levels:

1. **Name and description:** about a hundred tokens, always in the prompt.
2. **Body:** loaded when the agent picks the skill. Keeping it under 5,000 tokens is recommended.
3. **Files:** notes in `references/` and programs in `scripts/`, used only when the body says so.

## Code
Teacher note: Show the code, not the output. Question: "What two numbers will it print?" Then they run it and report. Call next_stage only after the run. Hint: multiply by the number of skills. Answer: 200000 and 9000.

This takes forty skills whose bodies are all 5,000 tokens.

```python
SKILLS = 40
LABEL = 100    # tokens for name and description
BODY = 5000    # tokens for one body

everything = SKILLS * BODY
layers = SKILLS * LABEL + 1 * BODY

print("all bodies:", everything)
print("in layers:", layers)
```

Expected output:

```text
all bodies: 200000
in layers: 9000
```

## Break
Teacher note: The learner writes the body line; you do not. Question: "What line will you write so the program does the adding?" Hint: name the script, and say what to do with its numbers. Answer: a line such as "Run scripts/total.py and copy its numbers. Never add them yourself."

Second problem: models are good at judgment and weak at exact work, such as adding thirty numbers. A program is exact and always the same. But the agent runs a script only when the body says to.

Add this below your code and run it. It stands in for an agent that does what the body says.

```python
from decimal import Decimal

body = "Add up the amounts and write a report."

def total_py():
    amounts = "48.50 62.00 120.00 34.25 120.00 18.75 12.50 48.50 9.00"
    return sum(Decimal(a) for a in amounts.split())

if "scripts/total.py" in body:
    print("script says:", total_py())
else:
    print("no script: the model adds by itself")
```

Expected output:

```text
no script: the model adds by itself
```

Rewrite `body` in 1 to 3 lines so the script does the adding.

## Wrap
Teacher note: Question: "In one line: why put exact work in a script?" Hint: compare how a model and a program add. Answer: a program is exact and always the same, and only its output enters the conversation.

A script runs with real power, so a good agent keeps walls around it: paths stay inside the skill folder, and the script gets no secrets and a time limit.

In one line, why put exact work in a script?

Next, in "Same Skill, Different Models": you change nothing, and the skill stops working.
