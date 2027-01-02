# Lesson 4: Writing the Instructions

Goal: Write a skill body with steps, a format and gotchas that tell the model what it cannot guess.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "The body says be accurate and be clear. Why did nothing change? A) the model did not read it B) the model already tries to do that C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; the idea comes next.

A team writes a skill for meeting notes. The body says: "Be accurate. Be clear. Write high quality notes." The next summary looks the same as before, and it still names an owner for a task that nobody took.

Why did nothing change, and what would you write?

## Concept
Teacher note: Link to their guess. Question: "Which line belongs in a skill body? A) Write clearly. B) If no date was said, write no date. C) Be a helpful assistant." Hint: which one could the model not know? Second question if wrong: "Which is a gotcha? A) Do your best. B) Think carefully. C) A wish is not a decision." (C). Answer: B.

A skill only helps with what the model cannot guess:

- **your steps**, in your order,
- **your format**, shown and not described,
- **your gotchas**, the mistakes the model makes without being told.

For example, a gotcha: "A wish is not a decision. Do not list it as one."

Keep the body short: under 500 lines and under 5,000 tokens is the recommendation.

Here are those three parts for the meeting notes, as a Python string, so you can test them.

    strong = """Steps:
    1. Read the whole transcript.
    2. List decisions, then action items.
    Format:
    - Decision: <text>
    - Action: <task> (owner: <name or none>)
    Gotchas:
    - A wish is not a decision.
    - Never invent an owner."""

In a real skill this text is the body of `SKILL.md`, below the second `---`. To test it, add `("with strong skill", strong)` to the list in the loop of the Code step. "Someone should update the docs" names nobody, so a good answer gives the owner as none. If it does not, change one line and run again.

### Go deeper (only if the learner asks)
**Leave out what the model already knows.** "Be accurate" changes little. "Write dates as 2026-03-05" changes the output.

**A body that works usually has**

    Steps:
    1. Read the whole transcript.
    2. List decisions, then action items.
    Format:
    - Decision: <text>
    - Action: <task> (owner: <name or none>)
    Gotchas:
    - A wish is not a decision.
    - Never invent an owner.

**Say why when it helps.** "Never invent an owner, because people act on this list" lets the model handle cases you did not write down.

**Show, do not describe.** One short example of good output teaches the format better than a paragraph about it.

**Grow it from failures.** Run the task without the skill, note what goes wrong, write only the lines that fix it, and run again. Delete lines that change nothing: each one takes room and attention.

**About the checker.** It only looks for the words "1.", "Format:" and "Gotchas:". A body can pass it and still be poor. Read the real output.

## Code
Teacher note: Show the code, not the output. Question: "How many calls go to the model, and what is different between them?" Then they run it and report. Call next_stage only after the run. Hint: look at the loop. Answer: two calls with the same request; only the second has the skill body as a system message.

You compare the same task with and without the skill, on a real model. A small checker gives hints about a body. It cannot tell if the instructions are good.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

In this course, the full steps are under "Setup (once)" in "The Anatomy of a Skill".

```python
import json, os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def chat(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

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
print("hints:", hints(weak))

talk = "Summarise: We agreed to ship Friday. Someone should update the docs."
for label, body in [("without skill", ""), ("with weak skill", weak)]:
    messages = [{"role": "user", "content": talk}]
    if body:
        messages.insert(0, {"role": "system", "content": body})
    print(label + ":", chat(messages, temperature=0).content)
```

How to read it:

- `hints` looks for numbered steps, a format and gotchas in the body.
- The loop runs one request twice, with nothing and with the weak body.
- The body goes in as a system message, the way an agent adds a loaded skill.
- Compare the two answers: what did the weak body change?

The `chat` function is the one from "The Anatomy of a Skill". To see how the body gets in: `messages` starts with only the `user` message, and `messages.insert(0, ...)` puts a `system` message in front of it. With an empty body nothing is added, so that run has no skill.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
hints: ['no numbered steps', 'no format', 'no gotchas']
without skill: Ship on Friday. Sam will update the docs.
with weak skill: Ship on Friday. Sam will update the docs by Friday.
```

## Wrap
Teacher note: Question: "In your own words: what should go into a skill body?" Hint: What can the model not guess about your job? Answer: What the model cannot guess, such as your steps, format and gotchas.

To know a skill helps, do the same task with and without it and compare. A checker like yours sees only words and shape, not quality.

In your own words, what should go into a skill body?

Next, in "Loading in Layers, and Scripts": what happens when there are forty of these bodies?
