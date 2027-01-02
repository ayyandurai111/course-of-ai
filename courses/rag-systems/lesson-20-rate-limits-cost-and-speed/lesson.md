# Lesson 20: Rate Limits, Cost and Speed

Goal: Survive "slow down" errors, and find out where the time goes.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A developer runs many test questions in a loop.

> **Question:** Question after question, very fast
> **Answer:** Error: HTTP 429

The app crashes instead of answering.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the app crash?" A) It sent requests faster than the service allows  B) The questions are wrong  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Retry with growing waits: 1 second, then 2, 4, 8, plus a small random extra (jitter) so many clients do not retry together. Stop after a few tries with a clear message.

For example, HTTP 429 means "slow down": wait 1 second, then 2, then 4, each with a small random extra.

The 429 from the test loop reaches Python as an error called `RateLimitError`. Timeouts and dropped connections are `APIConnectionError`, and 5xx is `InternalServerError`.

The `openai` client already retries these twice by itself. If you write your own loop, add `max_retries=0` inside `OpenAI(...)`, or the two sets of retries multiply.

    from openai import APIConnectionError, InternalServerError, RateLimitError
    TEMPORARY = (RateLimitError, APIConnectionError, InternalServerError)

    def ask_with_retry(prompt, tries=4):
        for attempt in range(tries):
            try:
                return ask(prompt)
            except TEMPORARY:
                if attempt < tries - 1:              # no wait after the last try
                    time.sleep(2 ** attempt + random.random())
        return "The service is busy. Please try again later."

`2 ** attempt` gives 1, 2, 4. `random.random()` adds between 0 and 1 second of jitter. This needs `import time` and `import random`.

To see where the time goes, use `time.perf_counter()`, a clock made for measuring. Subtract the start from the end:

    times = {}
    start = time.perf_counter()
    vector = embed([question], "query")[0]
    times["embed"] = time.perf_counter() - start

Do the same around search and the answer.

Teacher note: Teach the text above first. Then ask: "Why add jitter?" A) To make answers longer  B) So many clients do not all retry at the same moment  C) To skip the wait. Then STOP. The answer is B. If wrong, give this hint: "Think of many apps failing at once." If wrong again, give the answer kindly and go on.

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

import random
import time
from openai import RateLimitError

def ask_with_retry(prompt, tries=4):
    for attempt in range(tries):
        try:
            return ask(prompt)
        except RateLimitError:
            wait = 2 ** attempt + random.random()
            print("slow down: waiting", round(wait), "s")
            time.sleep(wait)
    return "The service is busy. Please try again later."

start = time.perf_counter()
print("ANSWER:", ask_with_retry("Say hello in one word."))
print("took under a minute:", time.perf_counter() - start < 60)
```

How to read it:

- Only the rate limit error is retried.
- The wait doubles each time, with jitter.
- After a few tries the user gets a clear message.
- The timer shows how to measure a step.

Teacher note: Show the program and "How to read it". Ask: "Is a wrong API key (401) retried by this code?" Then STOP. The answer: No: only `RateLimitError` is caught. The `openai` client also has its own built-in retries for some errors. If wrong, give this hint: "Which error does `except` name?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
ANSWER: Hello.
took under a minute: True
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why wait longer after each rate limit error?" Then STOP. A good answer: Growing waits give the service time to recover, and jitter spreads out the clients. If it is wrong, give this hint: "What if the service is still busy?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Agentic RAG". Its goal is: "Let the app decide how to search, and say "I don't know" when it still finds nothing." Promise nothing beyond that.
