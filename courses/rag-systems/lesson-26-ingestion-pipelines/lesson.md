# Lesson 26: Ingestion Pipelines

Goal: Re-index only the files that changed.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team rebuilds its whole index every night, then tries to be clever and only adds changed files.

> **Question:** How long can I return a tent?
> **Answer:** 30 days, or maybe 60 days.

The file now says only 60.

Teacher note: Ask: "Why do you think both numbers came back?" Then STOP. A good answer: The new chunks were added but the old ones of that file were never deleted. If it is wrong, give this hint: "What happened to the chunks made from yesterday's file?" and ask: "Does adding new text remove old text?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Keep a **hash** (a fingerprint of the content) for every file. New or changed: delete its old chunks, then add the new ones. Removed: purge its chunks and cached answers. Unchanged: do nothing.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "A folder has many files and one changed. What is the cheapest correct update?" A) Rebuild everything  B) Add the changed file's chunks only  C) Delete that file's old chunks, then add its new ones  D) Do nothing until tonight
Teacher note: The answer is C: Delete that file's old chunks, then add its new ones. Then STOP. If the pick is wrong, give this hint: "Cheap, and no old text left over." and ask: "Which option leaves neither old text nor extra work?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Say a team re-builds the whole index every night. It re-embeds every file, even though only one changed. It wastes time, money and rate limit.

The idea: keep a fingerprint (a hash) of every file in `var/manifest.json`. On each run, compare:

- New or changed file: delete its old chunks first, then add the new ones. If you skip the delete, the old text stays searchable.
- Removed file: purge its chunks and its cached answers.
- `--full` rebuilds everything.

The corpus version changes by itself, so old cached answers stop matching (the lesson "Fresh Caches and Prompt Caching").

**Delete the old chunks before you add the new ones.**

### Why a hash
A hash is a short code made from the content of a file. If one letter changes, the hash changes. If nothing changed, the hash is the same. Comparing hashes is fast and needs no model call.

### Mistakes to avoid
Do not forget to delete the old chunks of a changed file, or the old text stays searchable. Do not forget to clear the cached answers of a removed file, or the answer lives on after the document is gone.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
import hashlib

def h(text):
    return hashlib.sha256(text.encode()).hexdigest()

old = {"returns.md": h("30 days"), "shipping.md": h("2 to 4 days")}
now = {"returns.md": "60 days", "shipping.md": "2 to 4 days"}

changed = [name for name, text in now.items() if old.get(name) != h(text)]
print("changed or new:", changed)
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Only the file whose content changed gets a different hash. If the guess is wrong, give this hint: "Compare each file's text then and now." and ask: "Which file has new text?" If wrong again, explain kindly and let them run it.

Expected output:

```text
changed or new: ['returns.md']
```

## Stage 4: Break

The changed file is re-added.

```python
index = [("returns.md", "30 days")]

def update(name, text):
    global index
    index.append((name, text))

update("returns.md", "60 days")
print([text for _, text in index])
```

It prints:

```text
['30 days', '60 days']
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Clear the file's old rows first." and ask: "Which rows belong to this file before you add the new one?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    index.append((name, text))
```

With:

```python
    index = [row for row in index if row[0] != name]
    index.append((name, text))
```

Fixed output:

```text
['60 days']
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why delete before adding?" Then STOP. A good answer: Otherwise the old text stays searchable. If it is wrong, give this hint: "What can search still see?" and ask: "If both versions are in the index, which one will it pick?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Observability and Capstone". Its goal is: "See every question your app answers, and block changes that make it worse." Promise nothing beyond that.
