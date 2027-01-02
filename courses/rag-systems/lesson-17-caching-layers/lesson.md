# Lesson 17: Caching Layers

Goal: Stop paying twice for the same work by caching embeddings and exact answers.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A support app answers the same question every morning, paying each time. A cache was added.

> **Question:** What is your return policy?
> **Answer:** (yesterday's short answer, made with other settings)

Today the app is set to use more chunks and another model, but the answer did not change.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the old answer come back?" A) The cache did not notice the settings changed  B) The model remembers yesterday  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

A cache entry needs a key, a time to live, and a way to go stale. The rule: **everything that changes the result must be in the key.** For an exact answer: question, k, mode and model.

For example, if only the question is the key, changing k from 4 to 8 still returns the old answer.

A key with a whole chunk of text in it is very long, so we shrink it to a short fingerprint with **sha256** from Python's `hashlib`.

    import hashlib

    def make_key(*parts):
        text = "|".join(str(p) for p in parts)
        return hashlib.sha256(text.encode()).hexdigest()

1. `"|".join` glues the parts, with a mark so they cannot run together.
2. `.encode()` turns the text into bytes, because `sha256` only reads bytes.
3. `.hexdigest()` gives 64 letters and digits. The same input always gives the same result.

Next, the time to live. Save when each entry expires:

    import time
    cache = {}

    def put(key, value, ttl_seconds):
        cache[key] = (value, time.time() + ttl_seconds)

    def get(key):
        entry = cache.get(key)
        return entry[0] if entry and time.time() < entry[1] else None

For embeddings use `make_key(EMBED, kind, text)` and `30 * 24 * 60 * 60` seconds. For answers use `make_key(question.lower().strip(), k, mode, MODEL)` and `24 * 60 * 60`. `mode` is your search setting, such as `"hybrid"`. `get` returns `None` on a miss. A dictionary is lost when the program stops, so use a database to keep it.

Teacher note: Teach the text above first. Then ask: "Which belongs in the key of an exact answer cache?" A) Only the question  B) The question, k, mode and model  C) The time of day. Then STOP. The answer is B. If wrong, give this hint: "List everything that can change the answer." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A support team sees the same question every morning: "What is your return policy?" Each time the app embeds it, searches, and asks the model. Same work, same cost, same wait.

### Six places to cache
A RAG app can remember results in several places: (0) the chunk embeddings, which is the index itself, (1) the question embedding, (2) the retrieval result, (3) the rerank result, (4) the finished prompt, (5) the final answer. The provider also has its own prompt caching. That is different, and the lesson "Fresh Caches and Prompt Caching" covers it.

Every cache entry needs three things: a key, a time to live (TTL, how long it may be used), and a way it can go stale. The final answer saves the most, and it is also the most risky: an old answer can be wrong.

### The key rule
**Everything that changes the result must be in the key.** If the model or the number of chunks is not in the key, you may serve an answer made with different settings.

We build two layers now. Embeddings: key is model, kind and text, TTL 30 days. Exact answers: key is the cleaned question, k, mode and model, TTL 1 day.

### What goes into a key
A key holds everything that changes the result. For a question embedding that is the model, the kind of text and the text. For an exact answer it is also the number of chunks, the mode and the model. If one of these is missing from the key, an answer made with one setting can be served for another.

### Time to live
Every entry expires after its time to live. A short time gives fresher results but more misses. A long time saves more, but an old answer can be wrong if documents change (the lesson "Fresh Caches and Prompt Caching" deals with this).

### Where caches pay off
They pay off when many people ask the same things, such as an FAQ or a support desk. For questions that are always new, they save little.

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

cache = {}

def cached_ask(question, k=4):
    key = (question.lower().strip(), k, MODEL)
    if key in cache:
        return "cached", cache[key]
    cache[key] = ask(question)
    return "model call", cache[key]

print(cached_ask("How long to return a tent?"))
print(cached_ask("how long to return a tent?  "))
print(cached_ask("How long to return a tent?", k=8))
```

How to read it:

- The key holds the cleaned question, `k` and the model.
- A repeat is served from the cache with no model call.
- This short sample skips the time to live.

Teacher note: Show the program and "How to read it". Ask: "Which of the 3 calls is served from the cache?" Then STOP. The answer: Only the second. If wrong, give this hint: "Compare the three keys after lower() and strip()." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
('model call', "It depends on the shop's rules.")
('cached', "It depends on the shop's rules.")
('model call', 'Check the return policy.')
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why put the settings in the key?" Then STOP. A good answer: So an answer made with one setting is never served for another. If it is wrong, give this hint: "Think about what the key identifies." and ask: "Are two requests with different k the same request?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Semantic Cache". Its goal is: "Reuse an answer when a new question means the same as an old one, and know when that is dangerous." Promise nothing beyond that.
