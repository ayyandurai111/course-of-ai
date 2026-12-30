# Lesson 20: Rate Limits, Cost and Speed

Goal: Survive "slow down" errors, and find out where the time goes.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A developer runs many test questions in a loop.

> **Question:** Question after question, very fast
> **Answer:** Error: HTTP 429

The app crashes instead of answering.

Teacher note: Ask: "Why do you think it crashed?" Then STOP. A good answer: 429 means too many requests, and the app did not wait and try again. If it is wrong, give this hint: "What might the server be saying with that number?" and ask: "Is this a mistake in the question, or in the speed?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Retry with growing waits: 1 second, then 2, 4, 8, plus a small random extra (jitter) so many clients do not retry together. Stop after a few tries with a clear message.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Why add jitter?" A) To make answers longer  B) So many clients do not all retry at the same moment  C) To skip the wait  D) To hide the error
Teacher note: The answer is B: So many clients do not all retry at the same moment. Then STOP. If the pick is wrong, give this hint: "Think of many apps failing at once." and ask: "If everyone waits exactly the same time, what happens next?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A developer runs 50 test questions in a loop. After 30 of them, the app crashes with HTTP 429. That means "too many requests, slow down". Free tiers have limits, and they can change, so check the site.

### Wait, then try again
The fix is a retry. Wait 1 second, then 2, then 4, then 8, with a small random extra (jitter) so many clients do not retry together. **Retry only temporary errors: 429, 5xx and timeouts. Never retry a 401 or 400, because the same call will fail again.**

Caching also helps. A cached answer makes no call at all.

### Retry in detail
Wait 1 second, then 2, then 4, then 8. Add a small random extra (jitter). Stop after a few tries and show a clear message. Retry only temporary errors.

### Where the time goes
A question passes through stages: embed the question, search, rerank (if it is on), rewrite or expand (if it is on), and generate the answer. Usually the model's answer takes the longest. Measure each stage before you change anything, because the slow part is often not the one you expect.

### Ways to save time and money
Cache more. Send fewer chunks. Use a smaller model. Skip reranking or expansion for easy questions. Streaming (showing words as they arrive) makes the app feel faster, but we do not build it here.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
replies = [429, 429, 200]
wait = 1

for status in replies:
    if status == 200:
        print("answer received")
        break
    print("got", status, "- wait", wait, "s")
    wait *= 2
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Two failures with waits of 1 and 2 seconds, then success. The toy prints the wait and does not sleep. If the guess is wrong, give this hint: "wait is doubled after each failure." and ask: "What is the value of wait at the second failure?" If wrong again, explain kindly and let them run it.

Expected output:

```text
got 429 - wait 1 s
got 429 - wait 2 s
answer received
```

## Stage 4: Break

The API key is wrong (401), and the app keeps trying anyway.

```python
def call(status):
    for wait in [1, 2, 4, 8]:
        print("got", status, "- retry in", wait, "s")
    print("gave up")

call(401)
```

It prints:

```text
got 401 - retry in 1 s
got 401 - retry in 2 s
got 401 - retry in 4 s
got 401 - retry in 8 s
gave up
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Only temporary errors can succeed on a second try." and ask: "Will the same wrong key work a few seconds later?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    for wait in [1, 2, 4, 8]:
```

With:

```python
    if status not in (429, 500, 502, 503):
        return print("stop:", status, "needs fixing, not retrying")
    for wait in [1, 2, 4, 8]:
```

Fixed output:

```text
stop: 401 needs fixing, not retrying
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why never retry a 401 or 400?" Then STOP. A good answer: The same call will fail again; retrying only wastes time. If it is wrong, give this hint: "What would have to change for it to work?" and ask: "Does waiting fix a wrong key?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Agentic RAG". Its goal is: "Let the app decide how to search, and say "I don't know" when it still finds nothing." Promise nothing beyond that.
