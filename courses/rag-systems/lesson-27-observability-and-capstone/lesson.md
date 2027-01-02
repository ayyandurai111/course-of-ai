# Lesson 27: Observability and Capstone

Goal: See every question your app answers, and block changes that make it worse.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A customer says an answer was wrong yesterday.

> **Question:** Why did the app say that?
> **Answer:** (nothing was saved)

Nobody can see what was retrieved or how long it took.

Teacher note: Ask, as an optional guess from everyday sense: "Why can nobody explain yesterday's answer?" A) Nothing was recorded when it was made  B) The customer is wrong  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Write one JSON line per question to a trace log: question, groups, mode, cache result, stage times, chunk ids, corpus version and whether it refused. Never log secrets, and remember that questions can hold private details.

For example, one log line can hold the question, the chunk ids and the time each stage took, but never the API key.

A trace file is **JSON Lines**: one JSON object on each line. To read it back: `[json.loads(line) for line in open("var/trace.log", encoding="utf-8")]`. Create the `var` folder before writing. Save `groups` as `sorted(groups)`, because `json.dumps` cannot write a set. Stage times come from lesson 20.

The quality gate is a second small script, `gate.py`:

    import os, sys

    MIN_HIT_RATE = float(os.environ.get("MIN_HIT_RATE", "0.8"))
    hit = run_tests()                        # hit@4, as in lesson 15
    print(f"hit@4 {hit:.2f}, need {MIN_HIT_RATE}")
    if hit < MIN_HIT_RATE:
        sys.exit(1)

`run_tests` is your lesson 15 loop, returning the hit rate. The **exit code** is the number a program hands back: 0 means fine, anything else means failed. CI stops the release when it sees 1.

Teacher note: Teach the text above first. Then ask: "Which should NOT go into the trace?" A) Stage times  B) Chunk ids  C) The API key. Then STOP. The answer is C. If wrong, give this hint: "Logs live longer than you expect." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Say a developer gets a complaint about a wrong answer, but nothing was saved. She cannot see what was retrieved or how long it took. So the app writes one JSON line per question to `var/trace.log`: question, groups, mode, cache result, stage times, chunk ids, corpus version, and whether the answer was "I don't know".

Many "I don't know" lines may mean documents are missing. Slow stages show where to optimise.

What not to log: secrets and personal data. Logs live longer than you expect. Questions can contain private details, so decide who may read `var/trace.log`.

### Two tools for one goal
A trace tells you what happened after the fact. A quality gate stops a bad change before it goes out: it runs your test questions and fails if the score is too low. In this lesson you build both, and then you check your whole project against a short list.

A quality gate is a script that checks hit@4 on your test set and exits with code 1 if it is below `MIN_HIT_RATE` (default 0.8).

Run it before every release, and in CI (automatic checks on each change) after any change to chunking, models or prompts.

### Capstone checklist
Documents loaded. Chunks sensible. Hybrid search and rerank. Grounded answers with sources. Retrieval and answer evaluation. Caches with versions. Retries. Security scan. Permissions. Incremental ingest. Traces. The gate.

Where next: a bigger vector database, streaming answers, and real users.

## Stage 3: Code

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])

MODEL = os.environ.get("NVIDIA_MODEL", "mistralai/mistral-large-4-1t-a52b")

def ask(prompt):
    reply = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": prompt}])
    return reply.choices[0].message.content

import json
import time

start = time.perf_counter()
answer = ask("Using only this: Tents: return within 60 days.\nCan I return a tent?")
trace = {"question": "Can I return a tent?", "chunks": ["r-1"],
         "seconds": round(time.perf_counter() - start, 2),
         "refused": "i don't know" in answer.lower()}

with open("trace.jsonl", "a") as f:
    f.write(json.dumps(trace) + "\n")

print("ANSWER:", answer)
print("LOGGED:", sorted(trace))
```

How to read it:

- The time is measured around the model call.
- One JSON line per question is added to a file.
- The key is never written.

Teacher note: Show the program and "How to read it". Ask: "Is the API key saved in the trace?" Then STOP. The answer: No: it is not one of the fields. If wrong, give this hint: "Read the names inside `trace`." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
ANSWER: Yes, within 60 days.
LOGGED: ['chunks', 'question', 'refused', 'seconds']
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why keep a trace of every question?" Then STOP. A good answer: The trace shows what was retrieved and how long each step took. If it is wrong, give this hint: "How would you explain yesterday's wrong answer?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. This is the last lesson: congratulate the learner and name one thing from the capstone checklist they could build next.
