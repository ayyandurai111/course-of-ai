# Lesson 27: Observability and Capstone

Goal: See every question your app answers, and block changes that make it worse.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A customer says an answer was wrong yesterday.

> **Question:** Why did the app say that?
> **Answer:** (nothing was saved)

Nobody can see what was retrieved or how long it took.

Teacher note: Ask: "Why do you think nobody can explain the answer?" Then STOP. A good answer: The app kept no record of what it retrieved and did. If it is wrong, give this hint: "What would you need to look at?" and ask: "Was anything written down when the question came in?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Write one JSON line per question to a trace log: question, groups, mode, cache result, stage times, chunk ids, corpus version and whether it refused. Never log secrets, and remember that questions can hold private details.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Which should NOT go into the trace?" A) Stage times  B) Chunk ids  C) The API key  D) Corpus version
Teacher note: The answer is C: The API key. Then STOP. If the pick is wrong, give this hint: "Logs live longer than you expect." and ask: "Which of these would harm you if someone read the log?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
import json

trace = {"question": "return a tent?", "chunks": ["r-1", "r-2"],
         "ms": {"retrieve": 40, "generate": 900}, "refused": False}
line = json.dumps(trace)

saved = json.loads(line)
print(saved["chunks"])
print("slowest:", max(saved["ms"], key=saved["ms"].get))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The line holds the chunk ids and times, and the biggest time names the slow stage. If the guess is wrong, give this hint: "max picks the key with the largest number." and ask: "Which of the two times is larger?" If wrong again, explain kindly and let them run it.

Expected output:

```text
['r-1', 'r-2']
slowest: generate
```

## Stage 4: Break

A quality gate should block a bad change. The score drops, and the release still goes out.

```python
MIN_HIT_RATE = 0.8
hit_rate = 0.5

exit_code = 0

print("hit@4:", hit_rate)
print("release blocked" if exit_code else "released")
```

It prints:

```text
hit@4: 0.5
released
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The exit code must depend on the score." and ask: "When should the code be 1?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
exit_code = 0
```

With:

```python
exit_code = 1 if hit_rate < MIN_HIT_RATE else 0
```

Fixed output:

```text
hit@4: 0.5
release blocked
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why do you need both the trace and the gate?" Then STOP. A good answer: The trace explains what happened; the gate stops a bad change before it happens. If it is wrong, give this hint: "One looks back and one looks forward." and ask: "Which one acts before customers see the change?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. This is the last lesson: congratulate the learner and name one thing from the capstone checklist they could build next.
