# Lesson 6: Vector Store

Goal: Store chunks with their vectors in a file and search them by meaning.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's app searches its chunk file by meaning.

> **Question:** What is the capital of Peru?
> **Answer:** From your documents: Tents can be returned within 60 days.

Nothing about Peru is in the shop's files.

Teacher note: Ask, as an optional guess from everyday sense: "Why might it show a tent rule for a question about Peru?" A) The search always returns its closest rows, even bad ones  B) The tent file mentions Peru  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

A vector store is rows in a file: id, text, vector and details. Search is a loop that compares the question vector with every row and takes the top k. For thousands of chunks, that is enough. It always returns k rows, and only the score hints whether they are useful.

For example, with k = 2 you get 2 rows back for any question, each with a score.

In lesson 5 you used `cosine`. The demo below only multiplies and adds (the dot product). That is safe here because this model returns vectors of length 1, so both give the same score. With another model, check that or keep `cosine`.

The demo saves a JSON file. Here is the same store in **SQLite**, a database that comes with Python:

    import json, sqlite3

    db = sqlite3.connect("rag.db")
    db.execute("CREATE TABLE IF NOT EXISTS chunks "
               "(id TEXT PRIMARY KEY, text TEXT, vector TEXT, meta TEXT)")

    def add(cid, text, vector, meta):
        db.execute("INSERT OR REPLACE INTO chunks VALUES (?, ?, ?, ?)",
                   (cid, text, json.dumps(vector), json.dumps(meta)))
        db.commit()                                  # without this, nothing is saved

Search reads every row, scores it and keeps the best `k`:

    def search(q, k=4):
        rows = db.execute("SELECT text, vector, meta FROM chunks").fetchall()
        scored = [(sum(a * b for a, b in zip(q, json.loads(v))), t, json.loads(m))
                  for t, v, m in rows]
        return sorted(scored, key=lambda r: r[0], reverse=True)[:k]

`meta` holds details such as `{"source": "returns.md", "page": 1}`. `add` with an existing id replaces that row. When the loop gets slow, **numpy** (`pip install numpy`) does all the scores at once: `scores = np.array(vectors) @ np.array(q)`.

Teacher note: Teach the text above first. Then ask: "You search for something your documents never mention, with k = 3. What comes back?" A) Nothing  B) An error  C) Three rows with scores. Then STOP. The answer is C. If wrong, give this hint: "The loop only sorts and cuts." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team thinks they need a big special "vector database". At this size they do not. A vector store is rows in a file, and search is a loop: compare the question vector with every chunk vector and take the top k (the best few).

We use SQLite, a small database in one file (`var/rag.db`), and numpy for the maths. Extra details of a chunk are saved as JSON in a `meta` column.

### The honest limit
This is fine for thousands of chunks. With hundreds of thousands, use a real vector database, for example FAISS, Chroma or pgvector.

**At small size, a vector store is rows plus a loop.**

### What is in the store
Each row holds an id, the chunk text, its vector (the list of numbers) and some details such as the source and page. To search: embed the question, compare it with every stored vector, sort by score and keep the top k.

### Why not a big vector database yet
For thousands of chunks, a loop is fast enough and easy to read. You can open the SQLite file and see every row. Big databases add special indexes for speed, but they also add more to run and to learn. If you start simple, you will know exactly what a vector database does for you when you need one.

### Watch out
Search always returns k results, even for a question that has nothing to do with your documents. The score is the only hint. The lesson "Grounded Answers" uses it.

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

import json

texts = ["Tents can be returned within 60 days.",
         "Orders arrive in 2 to 4 days.",
         "Shoes can be returned within 30 days."]
rows = [{"id": i, "text": t, "vector": v}
        for i, (t, v) in enumerate(zip(texts, embed(texts, "passage")))]
with open("store.json", "w") as f:
    json.dump(rows, f)

with open("store.json") as f:
    store = json.load(f)
q = embed(["What is the capital of Peru?"], "query")[0]

def score(row):
    return sum(a * b for a, b in zip(q, row["vector"]))

top = sorted(store, key=score, reverse=True)[:2]
print("ROWS BACK:", len(top))
for row in top:
    print(round(score(row), 2), row["text"])
```

How to read it:

- Each row holds an id, the text and its vector.
- The rows are saved to a file and read back.
- Search scores every row and keeps the top 2.

Teacher note: Show the program and "How to read it". Ask: "Nothing here is about Peru. How many rows come back?" Then STOP. The answer: Two, because search returns the closest rows whatever they are. If wrong, give this hint: "Look at `[:2]`." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
ROWS BACK: 2
0.0 Tents can be returned within 60 days.
0.0 Orders arrive in 2 to 4 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why do scores matter in the search results?" Then STOP. A good answer: Search always returns rows, and the score hints whether they are useful. If it is wrong, give this hint: "What comes back when nothing fits?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Retrieve and Answer". Its goal is: "Ask a question and get an answer built from the retrieved chunks, with a list of sources." Promise nothing beyond that.
