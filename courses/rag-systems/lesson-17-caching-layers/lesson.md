# Lesson 17: Caching Layers

Goal: Stop paying twice for the same work by caching embeddings and exact answers.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A support app answers the same question every morning, paying each time. A cache was added.

> **Question:** What is your return policy?
> **Answer:** (yesterday's short answer, made with other settings)

Today the app is set to use more chunks and another model, but the answer did not change.

Teacher note: Ask: "Why do you think the answer did not change?" Then STOP. A good answer: The cache looked only at the question, so it returned an answer made with old settings. If it is wrong, give this hint: "What did the cache use to recognise the request?" and ask: "Did the number of chunks take part in the lookup?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

A cache entry needs a key, a time to live, and a way to go stale. The rule: **everything that changes the result must be in the key.** For an exact answer: question, k, mode and model.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Which belongs in the key of an exact answer cache?" A) Only the question  B) The question, k, mode and model  C) The time of day  D) The length of the answer
Teacher note: The answer is B: The question, k, mode and model. Then STOP. If the pick is wrong, give this hint: "List everything that can change the answer." and ask: "If you change the model, should the old answer still be used?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
cache = {}

def ask(question):
    key = question.lower().strip()
    if key in cache:
        return "cached"
    cache[key] = "60 days"
    return "model call"

print(ask("How long to return a tent?"))
print(ask("how long to return a tent?  "))
print(ask("How long to return a tent"))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The second differs only in case and spaces, which are cleaned. The third has no question mark, so the key differs. If the guess is wrong, give this hint: "Look at what lower() and strip() remove." and ask: "Does strip() remove a question mark?" If wrong again, explain kindly and let them run it.

Expected output:

```text
model call
cached
model call
```

## Stage 4: Break

Now k changes, and the old answer is served.

```python
cache = {}

def ask(question, k, model):
    key = question
    if key in cache:
        return cache[key]
    cache[key] = f"answer with k={k}, {model}"
    return cache[key]

print(ask("return policy?", 4, "model-a"))
print(ask("return policy?", 8, "model-b"))
```

It prints:

```text
answer with k=4, model-a
answer with k=4, model-a
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The key must change when the settings change." and ask: "Which two values differ between the calls?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    key = question
```

With:

```python
    key = (question, k, model)
```

Fixed output:

```text
answer with k=4, model-a
answer with k=8, model-b
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why put the settings in the key?" Then STOP. A good answer: So an answer made with one setting is never served for another. If it is wrong, give this hint: "Think about what the key identifies." and ask: "Are two requests with different k the same request?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Semantic Cache". Its goal is: "Reuse an answer when a new question means the same as an old one, and know when that is dangerous." Promise nothing beyond that.
