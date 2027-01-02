# Lesson 19: Fresh Caches and Prompt Caching

Goal: Make sure caches never serve answers from old documents, and understand the provider's prompt caching.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop changes its return rule from 30 days to 60 and updates the documents.

> **Question:** How long can I return a tent?
> **Answer:** 30 days.

The new document says 60 days.

Teacher note: Ask, as an optional guess from everyday sense: "Why does the app still say 30 days?" A) A saved answer from the old document was reused  B) The model cannot read 60  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Put a **version** in every key. A short fingerprint of the chunks changes when any chunk changes, so old entries simply stop matching. Nobody has to delete them by hand.

For example, if the fingerprint of the chunks is part of the key, editing one chunk changes the key and the old entry no longer matches.

The fingerprint uses `sha256`, as in lesson 17. The code below joins the chunks with `"|"`, turns the text into bytes with `.encode()`, and keeps the first 6 characters of `.hexdigest()`.

You can write the version function for your own store like this:

    import hashlib

    def corpus_version(chunk_texts):
        joined = "|".join(sorted(chunk_texts))
        return hashlib.sha256(joined.encode()).hexdigest()[:16]

`sorted` gives the same version when the same chunks arrive in another order. Hash the texts, or ids that are made from the text. Plain ids such as 1, 2, 3 do not change when a chunk is edited. Work the version out after each indexing run, not for each question. Six characters is fine for a demo, and 16 leaves much less chance of two versions matching.

Teacher note: Teach the text above first. Then ask: "A document is edited. What happens to the old cache entry?" A) It is edited too  B) It stops matching because the version changed  C) It crashes the app. Then STOP. The answer is B. If wrong, give this hint: "The version is part of the key." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team changes its return rule from 30 days to 60. The documents are updated. But the cache still holds yesterday's answer, "30 days", and keeps serving it. Nothing is broken. The cache simply does not know.

### Put a version in every key
`store.corpus_version()` makes a short fingerprint from all chunk ids. If any chunk is added, removed or edited, the version changes. We put it in every cache key and in the semantic cache scope. **Old entries are never deleted by hand. They just stop matching.**

### Provider prompt caching is something else
Some providers store the processed start of your prompt (the prefix) and charge less when the next prompt starts the same way. That cache belongs to the provider. You cannot read it. You can only help it by keeping the start of your prompt identical. It needs an identical start, and some providers need a minimum length and drop entries after a few minutes. Not every model supports it. So put stable parts first (system rules) and changing parts last (context, question). Never put a timestamp or a user ID at the start.

### Watch out
Without a version, nothing is broken and nothing warns you. The app just gives old answers. That is why the version goes into every key from the start.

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

import hashlib

def version(chunks):
    return hashlib.sha256("|".join(chunks).encode()).hexdigest()[:6]

cache = {}

def answer(question, chunks):
    key = (question, version(chunks))
    if key in cache:
        return "cached: " + cache[key]
    cache[key] = ask(f"Using only this: {chunks}\n{question}")
    return "model: " + cache[key]

print(answer("How long to return a tent?", ["Return within 30 days."]))
print(answer("How long to return a tent?", ["Return within 30 days."]))
print(answer("How long to return a tent?", ["Return within 60 days."]))
```

How to read it:

- `version` makes a short fingerprint of the chunks.
- The fingerprint is part of the cache key.
- Providers may also discount prompts that start the same way, so keep fixed rules first.

Teacher note: Show the program and "How to read it". Ask: "How many times is the model called?" Then STOP. The answer: Twice: once for each version of the chunks. If wrong, give this hint: "Which of the three calls has the same key as an earlier one?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
model: 30 days.
cached: 30 days.
model: 60 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why put a version in the cache key?" Then STOP. A good answer: The new version makes the old answer stop matching. If it is wrong, give this hint: "What changes when a document is edited?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Rate Limits, Cost and Speed". Its goal is: "Survive "slow down" errors, and find out where the time goes." Promise nothing beyond that.
