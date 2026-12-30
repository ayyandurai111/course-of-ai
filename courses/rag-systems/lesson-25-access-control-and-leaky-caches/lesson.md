# Lesson 25: Access Control and Leaky Caches

Goal: Make sure each person only gets answers from documents they may read.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team adds a staff handbook to the index.

> **Question:** Is there a staff discount? (asked by a customer)
> **Answer:** Yes, staff get 30% off.

Nobody planned to tell customers.

Teacher note: Ask: "Why do you think the customer got the staff answer?" Then STOP. A good answer: The search looked at every chunk; nothing checked who was asking. If it is wrong, give this hint: "Which chunks could the search see?" and ask: "Where in the app is the customer's group checked?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Check permission **at retrieval time**, before the model sees anything. Each chunk is saved with the groups that may read it, and only the asker's chunks are searched. The default is public only.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Where should the permission check happen?" A) Before the text reaches the model  B) After the answer is written  C) Only in the web page  D) When the file is named
Teacher note: The answer is A: Before the text reaches the model. Then STOP. If the pick is wrong, give this hint: "Once a secret is in the prompt, it can come out." and ask: "Can a model reveal text it was never given?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Say a team adds a staff handbook to the index. It says staff get 30% off. A customer asks, "Is there a staff discount?" and the app answers. Nobody planned that.

The rule: **check permission at retrieval time, before the model sees anything.** Filtering the answer afterwards is too late, because the secret is already in the prompt.

Here a file at the top of `data/` is "public". A file inside a folder belongs to that folder's group, so `staff/internal-hr.md` is for `staff`. The default is public only.

### How the check works
Each chunk is saved with the groups that may read it. At question time, only the chunks of the asker's groups are searched. The model never sees the rest, so it cannot leak them.

### Caches can undo your permissions
Three leaks to know:

- A cached answer made for staff is served to the public. The fix is to put the groups in every cache key.
- A deleted document is still in the index or in cached answers. The fix is `store.purge_source`, which deletes its chunks and clears the caches.
- Permissions go stale when a folder moves. Re-index after any move.

When you are unsure, fail closed: give less, not more.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
chunks = [("Returns within 60 days.", "public"),
          ("Staff get 30% off.", "staff")]

def search(groups):
    return [text for text, group in chunks if group in groups]

print(search({"public"}))
print(search({"public", "staff"}))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: A customer sees only the public chunk; staff see both. If the guess is wrong, give this hint: "Each chunk is kept only if its group is in the asker's groups." and ask: "Is 'staff' inside the first set?" If wrong again, explain kindly and let them run it.

Expected output:

```text
['Returns within 60 days.']
['Returns within 60 days.', 'Staff get 30% off.']
```

## Stage 4: Break

A staff member asks first. Then a customer asks the same question.

```python
cache = {}

def ask(question, groups):
    key = question
    if key not in cache:
        cache[key] = "30% off" if "staff" in groups else "I don't know"
    return cache[key]

print(ask("staff discount?", {"public", "staff"}))
print(ask("staff discount?", {"public"}))
```

It prints:

```text
30% off
30% off
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The cache must know who the answer was made for." and ask: "What differs between the two calls?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    key = question
```

With:

```python
    key = (question, tuple(sorted(groups)))
```

Fixed output:

```text
30% off
I don't know
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why put the groups in the cache key?" Then STOP. A good answer: So an answer made for one group is never served to another. If it is wrong, give this hint: "Who was the cached answer made for?" and ask: "Is it the same request if another person asks?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Ingestion Pipelines". Its goal is: "Re-index only the files that changed." Promise nothing beyond that.
