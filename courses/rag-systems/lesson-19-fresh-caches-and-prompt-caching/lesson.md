# Lesson 19: Fresh Caches and Prompt Caching

Goal: Make sure caches never serve answers from old documents, and understand the provider's prompt caching.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop changes its return rule from 30 days to 60 and updates the documents.

> **Question:** How long can I return a tent?
> **Answer:** 30 days.

The new document says 60 days.

Teacher note: Ask: "Why do you think the app still says 30 days?" Then STOP. A good answer: A cache still holds the old answer, and nothing told it the documents changed. If it is wrong, give this hint: "The documents are new. Where else could the old words be stored?" and ask: "Does a cache read the documents when it returns an answer?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Put a **version** in every key. A short fingerprint of the chunks changes when any chunk changes, so old entries simply stop matching. Nobody has to delete them by hand.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "A document is edited. What happens to the old cache entry?" A) It is edited too  B) It stops matching because the version changed  C) It crashes the app  D) It is served until someone deletes it
Teacher note: The answer is B: It stops matching because the version changed. Then STOP. If the pick is wrong, give this hint: "The version is part of the key." and ask: "If the key changes, can the old entry still be found?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team changes its return rule from 30 days to 60. The documents are updated. But the cache still holds yesterday's answer, "30 days", and keeps serving it. Nothing is broken. The cache simply does not know.

### Put a version in every key
`store.corpus_version()` makes a short fingerprint from all chunk ids. If any chunk is added, removed or edited, the version changes. We put it in every cache key and in the semantic cache scope. **Old entries are never deleted by hand. They just stop matching.**

### Provider prompt caching is something else
Some providers store the processed start of your prompt (the prefix) and charge less when the next prompt starts the same way. That cache belongs to the provider. You cannot read it. You can only help it by keeping the start of your prompt identical. It needs an identical start, and some providers need a minimum length and drop entries after a few minutes. Not every model supports it. So put stable parts first (system rules) and changing parts last (context, question). Never put a timestamp or a user ID at the start.

### Watch out
Without a version, nothing is broken and nothing warns you. The app just gives old answers. That is why the version goes into every key from the start.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
import hashlib

def version(chunks):
    return hashlib.sha256("|".join(chunks).encode()).hexdigest()[:6]

cache = {}
old = ["return within 30 days"]
new = ["return within 60 days"]
cache[("tent?", version(old))] = "30 days"

print(cache.get(("tent?", version(old))))
print(cache.get(("tent?", version(new))))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The same chunks give the same version, so the first is found. The edited chunk gives a new version, so nothing is found. If the guess is wrong, give this hint: "What goes into the version?" and ask: "Do the two chunk lists give the same fingerprint?" If wrong again, explain kindly and let them run it.

Expected output:

```text
30 days
None
```

## Stage 4: Break

The provider offers a discount when two prompts start the same way. This app never gets it.

```python
rules = "Use only the context. Cite sources. "

def prompt(time, question):
    return time + " " + rules + question

a = prompt("09:00", "Return a tent?")
b = prompt("10:30", "Ship to Canada?")
print("starts the same:", a[:30] == b[:30])
```

It prints:

```text
starts the same: False
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Put what never changes at the front." and ask: "Which part is identical in every prompt?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    return time + " " + rules + question
```

With:

```python
    return rules + time + " " + question
```

Fixed output:

```text
starts the same: True
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why do stable parts go first?" Then STOP. A good answer: The provider's prompt cache needs an identical start. If it is wrong, give this hint: "Think about what the provider compares." and ask: "If the first characters differ, can the start be reused?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Rate Limits, Cost and Speed". Its goal is: "Survive "slow down" errors, and find out where the time goes." Promise nothing beyond that.
