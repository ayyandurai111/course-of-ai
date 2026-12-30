# Lesson 6: Vector Store

Goal: Store chunks with their vectors in a file and search them by meaning.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's app searches its chunk file by meaning.

> **Question:** What is the capital of Peru?
> **Answer:** From your documents: Tents can be returned within 60 days.

Nothing about Peru is in the shop's files.

Teacher note: Ask: "Why do you think it returned a tent rule?" Then STOP. A good answer: Search always returns the closest rows, even when none of them is useful. If it is wrong, give this hint: "What does the search do when nothing fits well?" and ask: "Can a list of scores be empty if there are rows to compare with?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

A vector store is rows in a file: id, text, vector and details. Search is a loop that compares the question vector with every row and takes the top k. For thousands of chunks, that is enough. It always returns k rows, and only the score hints whether they are useful.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "You search for something your documents never mention, with k = 3. What comes back?" A) Nothing  B) An error  C) Three rows with scores  D) Every row
Teacher note: The answer is C: Three rows with scores. Then STOP. If the pick is wrong, give this hint: "The loop only sorts and cuts." and ask: "Does the loop ever check whether a score is good enough?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
rows = [("tents", [0.9, 0.1]), ("shipping", [0.1, 0.9]), ("shoes", [0.7, 0.3])]
question = [0.0, 0.1]

def score(vector):
    return sum(a * b for a, b in zip(question, vector))

for name, vector in sorted(rows, key=lambda r: score(r[1]), reverse=True)[:2]:
    print(name, round(score(vector), 2))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The loop scores every row, sorts, and keeps two. Even low scores are returned. If the guess is wrong, give this hint: "Multiply the pairs and add them for each row." and ask: "Only the second number of the question is not zero. Which rows have the biggest second number?" If wrong again, explain kindly and let them run it.

Expected output:

```text
shipping 0.09
shoes 0.03
```

## Stage 4: Break

The index is built twice.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE chunks (id TEXT, text TEXT)")

def build():
    db.execute("INSERT INTO chunks VALUES (?, ?)", ("tent-1", "60 day returns"))

build()
build()
print("rows:", db.execute("SELECT COUNT(*) FROM chunks").fetchone()[0])
```

It prints:

```text
rows: 2
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The database must know that the same id means the same chunk." and ask: "What could you say about the id column, and what should an insert do when the id exists?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
db.execute("CREATE TABLE chunks (id TEXT, text TEXT)")

def build():
    db.execute("INSERT INTO
```

With:

```python
db.execute("CREATE TABLE chunks (id TEXT PRIMARY KEY, text TEXT)")

def build():
    db.execute("INSERT OR REPLACE INTO
```

Fixed output:

```text
rows: 1
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why does building twice now keep one row?" Then STOP. A good answer: The id is unique, so the second insert replaces the first. If it is wrong, give this hint: "Think about what identifies a chunk." and ask: "What do the two inserts have in common?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Retrieve and Answer". Its goal is: "Ask a question and get an answer built from the retrieved chunks, with a list of sources." Promise nothing beyond that.
