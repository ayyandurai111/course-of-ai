# Lesson 3: Descriptions That Trigger

Goal: Write a description that gets your skill picked at the right time, and test it.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "The instructions are excellent. Why might the agent ignore them? A) the instructions are too short B) the agent decides from the short description, which says too little C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; the idea comes next.

A team writes a skill for release notes. The instructions inside are excellent. The description says only: "Helps with documents." A user asks, "Turn these commits into a changelog." The agent does not load the skill.

Why not, and what would you change?

## Concept
Teacher note: Link to their guess. Question: "Which description is best? A) Helps with documents. B) Handles all writing tasks. C) Writes release notes from git commits. Use when the user wants a changelog." Hint: what would the user type? Second question if wrong: "What is missing from 'Formats dates.'? A) a licence B) when to use it C) a script" (B). Answer: C.

At the start the model sees only the **name** and **description** of each skill. The description decides if your skill is used. A good one says:

- **what** it does,
- **when** to use it,
- with the **words users really say**, such as "changelog" or "what changed".

For example: "Writes release notes from git commits. Use when the user wants a changelog."

To know whether a new description is better, test it on a few requests, each with the answer you expect. `choose` is the function in the Code step: it sends the model the skill list and one request, and returns a skill name or `none`.

    cases = [
        ("Turn these commits into a changelog", "release-notes"),
        ("What changed since Friday? Write it up.", "release-notes"),
        ("Read me the release notes", "none"),
        ("What should I cook tonight?", "none")]

    for request, want in cases:
        got = choose(request, clear)
        print(got == want, got, "<-", request)

Each line starts with `True` for a pass. A `False` shows which request to look at. A model may add a full stop or extra words, which `==` counts as a miss, so read `got` before you change the description.

### Go deeper (only if the learner asks)
**Two ways to fail**
- The skill is not chosen when it should be: the description is vague or uses other words than the user.
- It is chosen when it should not be: the description is too broad, such as "Helps with any writing".

**Write it like this**
- Start with what it does, using a verb: writes, converts, checks.
- Add "Use when..." with real situations.
- Include words users type, such as file types and task names.
- Say what it is not for if a similar skill exists.

**Test with a small set**
- Several requests that should pick it, worded differently.
- Several that should not, including near misses such as "read the release notes".
- Run each more than once, and write down the misses.

Change one thing in the description, then run the whole set again, so a fix for one request does not break another.

**With many skills** descriptions compete. Test your skill beside its neighbours, not alone.

## Code
Teacher note: Show the code, not the output. Question: "What can the model use to decide between picking the skill and saying none?" Then they run it and report. Call next_stage only after the run. Hint: read the system message. Answer: only each skill's name and description, and the request.

You test a description with real requests. Here they go to a real model: the same request is tried with a vague and a clear description, then with a request that should pick nothing.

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

def choose(request, skills):
    listing = "\n".join(f"- {name}: {text}" for name, text in skills.items())
    system = ("Skills:\n" + listing + "\nReply with only the name of the skill "
              "that fits the request, or none.")
    return chat([{"role": "system", "content": system},
                 {"role": "user", "content": request}], temperature=0).content.strip()

request = "Turn these commits into a changelog"
vague = {"release-notes": "Helps with documents."}
clear = {"release-notes": "Writes release notes from git commits. Use when the user "
                          "wants a changelog."}

print("vague:", choose(request, vague))
print("clear:", choose(request, clear))
print("other job:", choose("What should I cook tonight?", clear))
```

How to read it:

- `choose` lists only names and descriptions in the system message.
- It asks for one word back: a skill name, or none.
- `temperature=0` keeps runs more alike, but not always the same.
- The last three lines are the test cases: two descriptions, and one unrelated job.

The `chat` function is the one from "The Anatomy of a Skill". Three things are new here:

- The first message has the role `system`. It holds standing rules, here the skill list. The `user` message after it holds the request.
- `"\n".join(...)` turns the dictionary of skills into one line each, such as `- release-notes: Helps with documents.`
- `temperature` sets how much replies vary. `chat` passes it on through `**extra`.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
vague: none
clear: release-notes
other job: none
```

## Wrap
Teacher note: Question: "In your own words: why does the description decide whether a skill is picked?" Hint: What does the model read before it chooses? Answer: At that moment the model sees only names and descriptions.

A real model can choose differently from one run to the next, so one test is a clue, not a proof.

In your own words, why does the description decide whether a skill is picked?

Next, in "Writing the Instructions": the skill is picked, but its instructions change nothing.
