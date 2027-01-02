# Lesson 26: Ingestion Pipelines

Goal: Re-index only the files that changed.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team rebuilds its whole index every night, then tries to be clever and only adds changed files.

> **Question:** How long can I return a tent?
> **Answer:** 30 days, or maybe 60 days.

The file now says only 60.

Teacher note: Ask, as an optional guess from everyday sense: "Why might there be two different answers?" A) The old text stayed in the index next to the new  B) The model cannot count  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Keep a **hash** (a fingerprint of the content) for every file. New or changed: delete its old chunks, then add the new ones. Removed: purge its chunks and cached answers. Unchanged: do nothing.

For example, if returns.md changes, delete its old chunks first, then add the new ones. Leave shipping.md alone.

To fingerprint a file, hash its bytes. This also works for PDFs and pictures.

    import hashlib, json
    from pathlib import Path

    def file_hash(path):
        return hashlib.sha256(path.read_bytes()).hexdigest()

    manifest = Path("var/manifest.json")
    old = json.loads(manifest.read_text()) if manifest.exists() else {}
    new = {str(p): file_hash(p) for p in Path("data").rglob("*") if p.is_file()}
    changed = [name for name in new if old.get(name) != new[name]]
    removed = [name for name in old if name not in new]

Then update the index, and save the manifest last:

    for name in changed + removed:
        purge_source(name)                   # lesson 25
    for name in changed:
        index_file(name)                     # your load, chunk, embed and add
    manifest.parent.mkdir(exist_ok=True)
    manifest.write_text(json.dumps(new))

If the run crashes, the old manifest is still there, so the next run does the work again. For `--full`, set `changed = list(new)` when `"--full" in sys.argv` (needs `import sys`).

Teacher note: Teach the text above first. Then ask: "A folder has many files and one changed. What is the cheapest correct update?" A) Rebuild everything  B) Add the changed file's chunks only  C) Delete that file's old chunks, then add its new ones. Then STOP. The answer is C. If wrong, give this hint: "Cheap, and no old text left over." If wrong again, give the answer kindly and go on.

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

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])

EMBED = os.environ.get("NVIDIA_EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b")

def embed(texts, kind):
    data = client.embeddings.create(model=EMBED, input=texts,
                                    extra_body={"input_type": kind}).data
    return [d.embedding for d in data]

import hashlib

def h(text):
    return hashlib.sha256(text.encode()).hexdigest()

files = {"returns.md": "Return within 30 days.", "shipping.md": "Ships in 2 days."}
index, hashes = {}, {}

def update():
    for name, text in files.items():
        if hashes.get(name) != h(text):
            index[name] = (text, embed([text], "passage")[0])   # replaces the old entry
            hashes[name] = h(text)
            print("embedded", name)

update()
files["returns.md"] = "Return within 60 days."
print("--- after the edit")
update()
print([text for text, _ in index.values()])
```

How to read it:

- A hash is saved for each file.
- Only new or changed files are embedded again.
- The new entry replaces the old one. A full app also removes deleted files and their cached answers.

Teacher note: Show the program and "How to read it". Ask: "After the edit, which file is embedded again?" Then STOP. The answer: Only returns.md. If wrong, give this hint: "Whose hash changed?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
embedded returns.md
embedded shipping.md
--- after the edit
embedded returns.md
['Return within 60 days.', 'Ships in 2 days.']
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why delete before adding?" Then STOP. A good answer: Otherwise the old text stays searchable. If it is wrong, give this hint: "What can search still see?" and ask: "If both versions are in the index, which one will it pick?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Observability and Capstone". Its goal is: "See every question your app answers, and block changes that make it worse." Promise nothing beyond that.
