# Lesson 7: Portability

Goal: Make a skill work in agents that can do less, by saying what it needs and giving a fallback.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "The agent cannot run scripts and was told never to add. What would you change in the skill? A) repeat the order in capital letters B) give it a second way for when it cannot run scripts C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; B is the idea we build.

Your expense skill says: "Run scripts/total.py. Never add the numbers yourself." A colleague loads it in an agent that cannot run scripts. It cannot obey both rules. It makes up a total, or it stops.

What would you change?

## Concept
Teacher note: Link to their guess. Question: "Which makes the skill degrade instead of fail? A) a longer description B) a second copy of the script C) a fallback step: if you cannot run scripts, add by hand". Hint: what should the agent do instead? Second question if wrong: "Where do you say the skill needs Python? A) in the name B) in the compatibility field C) nowhere" (B). Answer: C.

Agents differ: some cannot read files or run scripts. A portable skill has habits:

- **Say what you need** in the `compatibility` field (at most 500 characters).
- **Give a fallback** for when a need is missing.
- **Describe actions**, not one agent's tool names, and keep paths inside the skill folder.

For example: "Run scripts/total.py. If you cannot run scripts, add the numbers by hand." The skill then **degrades**: it still works, less exactly.

Both habits go into the `SKILL.md` you already know: the need in the frontmatter, the fallback in the body.

    ---
    name: expense-report
    description: Builds an expense report. Use for receipts.
    compatibility: Needs Python 3 and permission to run scripts.
    ---
    Run scripts/total.py and copy its number.
    If you cannot run scripts, add the amounts one at a time
    and say that no program checked the total.

The path `scripts/total.py` starts from the skill folder, not from your computer's drive, so it still works when the folder is copied. An agent may ignore `compatibility`, which is why the fallback is in the body.

### Go deeper (only if the learner asks)
**What can differ between agents**
- Whether it can run scripts.
- Whether it can read other files in the skill folder.
- Network access and installed packages.
- Tool names, such as the name of the file-reading tool.

**Write for actions.** "Read the file" works in more places than the name of one product's tool.

**Declare needs.** For example: `compatibility: Needs Python 3 and permission to run scripts`. The field informs people and agents; do not expect every agent to enforce it.

**Write honest fallbacks.** Adding by hand is less exact, so say so: "If you cannot run scripts, add the amounts one at a time and tell the user the total was not checked by a program."

**Some skills should stop instead.** When a wrong result is costly, such as a payment, the right fallback is to say the need is missing and not guess.

**Test the weak case on purpose**, with no tools, as the sample does. The `fit` function only looks for fixed text, so also read the real answers.

## Code
Teacher note: Show the code, not the output. Question: "Which of the two bodies gives the model a way to finish with no tools?" Then they run it and report. Call next_stage only after the run. Hint: read the two bodies. Answer: only kind, which says what to do when scripts cannot run.

First a plain check of both bodies, then a real model in the position of an agent that cannot run scripts.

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

# an agent with no tools: it cannot run any script
for label, body in [("strict", strict), ("kind", kind)]:
    messages = [{"role": "system", "content": body + " You have no tools."},
                {"role": "user", "content": "Total: 48.50, 62.00 and 9.00. Be brief."}]
    print(label + ":", chat(messages, temperature=0).content)
```

How to read it:

- `fit` says ok, degrades or will fail, from the body and what the agent can do.
- `kind` is `strict` with one sentence replaced by a fallback.
- The loop sends no `tools`, so the model cannot run anything.
- Both calls ask the same thing; only the body differs.

Two details help when you write your own version:

- `fit` looks for the exact words "If you cannot run scripts". The same fallback in other words gets "will fail", so change the function if you change the wording.
- To check a total that the model added by hand, work it out in Python: `sum([48.50, 62.00, 9.00])` is `119.5`. Compare that with the reply.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
ok
will fail
degrades
strict: I cannot run scripts/total.py, and I may not add the numbers.
kind: Added by hand (no scripts here): 119.50.
```

## Wrap
Teacher note: Question: "In your own words: why does a portable skill need a fallback?" Hint: what happened without one? Answer: without it, an agent that lacks an ability fails or makes something up.

A checker can see that a fallback is written. It cannot prove that it works: for that, run the skill in an agent that really cannot run scripts.

In your own words, why does a skill need a fallback?

Next, in "Trust and Sharing": what if the skill was written by someone you do not know?
