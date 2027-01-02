# Lesson 6: Same Skill, Different Models

Goal: Compare models fairly with plain code, and make a skill clearer when a model misses.

Format: question-led

## Problem
Teacher note: Tell the story. Question: "Nobody changed the skill. What would you do to find out what is wrong? A) rewrite the whole skill at once B) run the same requests on each model and compare C) Not sure". Hint: do not hint or retry. Answer: any choice is fine; the model changed, so test the skill on each one.

A developer writes a skill and tests it on one model. It works every time. A colleague uses the same skill with another model. The skill loads, but the model skips the script, adds the numbers by itself and gets one wrong.

How would you find out what is wrong?

## Concept
Teacher note: Link to their guess. Question: "What is a fair way to compare two models? A) different requests for each B) ask one model to grade the other C) the same requests, scored by plain code". Hint: change only one thing. Second question if wrong: "A model passes once. What do you know? A) it always passes B) one run is a clue, not a proof C) it is the best" (B). Answer: C.

A skill is only text, and models differ in three places: **choosing** the skill, **following** its instructions, and **using tools** such as running a script.

Compare them with the same requests and settings, score with plain code, and run more than once.

    same skill + same request -> model A -> check
                              -> model B -> check

To run each model more than once, count the passes in a loop. In the Code step, `one_run` does one full run with one model, and `passed` gives `True` or `False`.

    for model in MODELS:
        wins = 0
        for i in range(10):
            wins += passed(one_run(model))
        print(model, wins, "of 10")

`True` counts as 1, so `wins` is the number of passes. This makes many calls, and the free API has rate limits: if you hit one, wait or use a smaller number. Write down the model names, settings and date with the counts.

### Go deeper (only if the learner asks)
**Where models differ**
- Choosing: one picks the skill, another answers directly.
- Following: a soft sentence such as "you can use the script" is taken as optional.
- Tools: a model may call a tool with wrong arguments, or not at all.

**Make wording firm where it matters.** Compare "You can use scripts/total.py if you like" with "Always run scripts/total.py and copy its number. Never add the amounts yourself." The second leaves less to choose.

**Score with code.** A fixed rule, such as script used and total correct, gives the same verdict each time. Reading answers by eye drifts.

**Count, do not guess.** One run each proves little. Run ten and compare how many pass. Keep the model names, settings and date, because hosted models change.

**When one model misses**
1. Read what it actually did.
2. Change one sentence.
3. Run all models again.

A change that helps a weaker model should not break the stronger one.

## Code
Teacher note: Show the code, not the output. Question: "What is the only thing that changes between the two runs?" Then they run it and report. Call next_stage only after the run. Hint: look at the last loop. Answer: the model name (and one extra setting only the nemotron model takes); skill, request and temperature are the same.

The same skill line and request go to two real models on NVIDIA. Plain code scores each run. To keep it short the script is not really run: the tool just returns the right sum. If a model name is not found, set `NVIDIA_MODEL_2` to another model with tool calling from build.nvidia.com.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

In this course, the full steps are under "Setup (once)" in "The Anatomy of a Skill".

```python
import json, os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODELS = [os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
          os.environ.get("NVIDIA_MODEL_2", "mistralai/mistral-large-4-1t-a52b")]

system = ("Skill expense-report: You can use scripts/total.py if you like. "
          "Run it with the run_script tool.")
task = "Amounts: 48.50 62.00 120.00 34.25 120.00 18.75 12.50 48.50 9.00. Total?"
run_script = {"type": "function", "function": {
    "name": "run_script", "parameters": {"type": "object", "required": ["path"],
                                         "properties": {"path": {"type": "string"}}}}}

def one_run(model):
    extra = {}
    if "nemotron" in model:
        extra = {"extra_body": {"chat_template_kwargs": {"enable_thinking": False}}}
    messages = [{"role": "system", "content": system}, {"role": "user", "content": task}]
    ran = False
    for step in range(3):
        msg = client.chat.completions.create(model=model, messages=messages, tools=[run_script],
                                             temperature=0, max_tokens=1000, **extra).choices[0].message
        if not msg.tool_calls:
            break
        messages.append(msg.model_dump(exclude_none=True))
        for call in msg.tool_calls:
            ran = True                          # the script stands in: it gives the sum
            messages.append({"role": "tool", "tool_call_id": call.id, "content": "473.50"})
    return {"ran_script": ran, "answer": msg.content or ""}

def passed(run):
    return run["ran_script"] and "473.5" in run["answer"]

for model in MODELS:
    run = one_run(model)
    print(model.split("/")[-1], "ran script:", run["ran_script"], "passed:", passed(run))
```

How to read it:

- `MODELS` holds two model names; each can be changed with an environment variable.
- `one_run` sends the skill and task, and notes whether the model asked for the script.
- `passed` needs both: the script was used and the right total is in the answer.
- One run per model is only a clue; run it a few times.

`one_run` is the tool loop from "Loading in Layers, and Scripts", made shorter. Some details:

- `run_script` is the schema that `tool("run_script", "path")` built there, written out.
- `ran` becomes `True` for any tool request. A stricter check also compares `call.function.name` and the `path`.
- `msg.content or ""` gives empty text when there is none, so the check does not crash.
- `extra` is an empty dictionary for the other model, so `**extra` adds nothing.
- `"473.5" in ...` is a simple check. It would also accept `1473.5` and miss `473,50`, so read the answers too.

Expected output. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words.

```text
nemotron-3.5-lightning-30b-a3b ran script: True passed: True
mistral-large-4-1t-a52b ran script: False passed: False
```

## Wrap
Teacher note: Question: "In your own words: why test a skill on every model you plan to use?" Hint: what did the second model do in the story? Answer: each model chooses, follows and uses tools differently, so a pass on one says little about another.

A pass on one model proves nothing about another. Only running it there does.

In your own words, why test a skill on every model you plan to use?

Next, in "Portability": the agent cannot run your script at all.
