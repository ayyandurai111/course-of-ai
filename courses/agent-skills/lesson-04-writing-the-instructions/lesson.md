# Lesson 4: Writing the Instructions

Goal: Write a skill body with steps, a format and gotchas that tell the model what it cannot guess.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "The body says be accurate and be clear. Why did nothing change?" Hint: would the model try to be unclear without the skill? Answer: the model already tries to do that.

A team writes a skill for meeting notes. The body says: "Be accurate. Be clear. Write high quality notes." The next summary looks the same as before, and it still names an owner for a task that nobody took.

Why did nothing change, and what would you write?

## Concept
Teacher note: Link to their guess. Question: "Which line belongs in a skill body? A) Write clearly. B) If no date was said, write no date. C) Be a helpful assistant. D) Use your judgment." Hint: which one could the model not know? Second question if wrong: "Which is a gotcha? A) Do your best. B) Think carefully. C) A wish is not a decision. D) Be polite." (C). Answer: B.

A skill only helps with what the model cannot guess:

- **your steps**, in your order,
- **your format**, shown and not described,
- **your gotchas**, the mistakes the model makes without being told.

Keep the body short: under 500 lines and under 5,000 tokens is the recommendation.

## Code
Teacher note: Show the code, not the output. Question: "How many hints will the weak body get?" Then they run it and report. Call next_stage only after the run. Hint: check the body against each rule. Answer: three hints.

A small checker gives hints about a body. It cannot tell if the instructions are good.

```python
def hints(body):
    found = []
    if "1." not in body:
        found.append("no numbered steps")
    if "Format:" not in body:
        found.append("no format")
    if "Gotchas:" not in body:
        found.append("no gotchas")
    return found

weak = "Be accurate. Be clear. Write high quality notes."
print(hints(weak))
```

Expected output:

```text
['no numbered steps', 'no format', 'no gotchas']
```

## Break
Teacher note: The learner writes the gotcha lines; you do not. Question: "What will you tell the model to write when nobody took a task, and when no date was said?" Hint: say the exact words you want to see. Answer: two lines such as "- If nobody took a task, write: owner nobody yet." and "- If no date was said, write: no date."

This body passes the checker but still lets the model invent things, because its gotcha is vague. Add this below your code and run it:

```python
body = """1. Read all the text.
2. List decisions, then action items.
Format: - owner: task (due date)
Gotchas:
- Be careful with owners and dates."""

def gaps(text):
    return [rule for rule in ("nobody yet", "no date") if rule not in text]

print(hints(body), gaps(body))
```

Expected output:

```text
[] ['nobody yet', 'no date']
```

Replace the vague line with 1 to 3 lines that say what to write, until both lists are empty.

## Wrap
Teacher note: Question: "In one line: what should go into a skill body?" Hint: think of the vague line you removed. Answer: what the model cannot guess, such as your steps, format and gotchas.

To know a skill helps, do the same task with and without it and compare. A checker like yours sees only words and shape, not quality.

In one line, what should go into a skill body?

Next, in "Loading in Layers, and Scripts": what happens when there are forty of these bodies?
