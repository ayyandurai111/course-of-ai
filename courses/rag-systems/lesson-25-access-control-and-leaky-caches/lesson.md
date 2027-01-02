# Lesson 25: Access Control and Leaky Caches

Goal: Make sure each person only gets answers from documents they may read.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team adds a staff handbook to the index.

> **Question:** Is there a staff discount? (asked by a customer)
> **Answer:** Yes, staff get 30% off.

Nobody planned to tell customers.

Teacher note: Ask, as an optional guess from everyday sense: "Why did a customer hear about the staff discount?" A) The search did not check who was asking  B) The model guessed 30%  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Check permission **at retrieval time**, before the model sees anything. Each chunk is saved with the groups that may read it, and only the asker's chunks are searched. The default is public only.

For example, a customer's search looks only at public chunks, so the staff line never reaches the model.

The folder rule is easy to write: the first folder under `data` is the group.

    from pathlib import Path

    def group_of(path):
        parts = Path(path).relative_to("data").parts
        return parts[0] if len(parts) > 1 else "public"

So `data/staff/internal-hr.md` gives `"staff"`. Save it as `meta["group"]` when you index. In `search`, remove other groups before you keep the top `k`:

    rows = [r for r in rows if json.loads(r[2])["group"] in groups]

Here `r[2]` is the `meta` column from lesson 6. Take `groups` from your login system, never from what the user types. In cache keys use `sorted(groups)`, so the same groups always give the same key. Deleting one file can be written like this:

    def purge_source(source):
        db.execute("DELETE FROM chunks WHERE json_extract(meta, '$.source') = ?",
                   (source,))
        db.commit()
        cache.clear()                  # and clear the semantic cache too

`json_extract` reads one field from the JSON in `meta`. `source` must match the saved text exactly.

Teacher note: Teach the text above first. Then ask: "Where should the permission check happen?" A) Before the text reaches the model  B) After the answer is written  C) Only in the web page. Then STOP. The answer is A. If wrong, give this hint: "Once a secret is in the prompt, it can come out." If wrong again, give the answer kindly and go on.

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

chunks = [("Returns are accepted within 60 days.", "public"),
          ("Staff get 30% off.", "staff")]

def answer(question, groups={"public"}):
    allowed = [text for text, group in chunks if group in groups]
    print("may read:", len(allowed))
    return ask(f"Use only this. If missing, say I don't know.\n{allowed}\n{question}")

print(answer("Is there a staff discount?"))
print(answer("Is there a staff discount?", {"public", "staff"}))
```

How to read it:

- Every chunk carries its group.
- The filter runs before the prompt is built.
- The default is public only.

Teacher note: Show the program and "How to read it". Ask: "How many chunks may the first call read?" Then STOP. The answer: One: only the public chunk. If wrong, give this hint: "What is the default value of `groups`?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
may read: 1
I don't know.
may read: 2
Yes, staff get 30% off.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why filter by group before building the prompt?" Then STOP. A good answer: Text that never reaches the model cannot leak into an answer. If it is wrong, give this hint: "Can the model repeat what it never saw?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Ingestion Pipelines". Its goal is: "Re-index only the files that changed." Promise nothing beyond that.
