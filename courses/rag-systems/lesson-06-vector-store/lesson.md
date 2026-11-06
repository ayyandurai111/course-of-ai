# Lesson 6: Vector Store

Goal: Store chunks with their vectors in a file and search them by meaning.

## Step 1: A database that is just rows
Teacher note: Ask: "We have 100 chunks with vectors. How would you find the closest to a question?" Wait. Most learners say "compare with all". Confirm that is exactly it.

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
Search always returns k results, even for a question that has nothing to do with your documents. The score is the only hint. Lesson 8 uses it.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we build the index and run a first search now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Index and search
Teacher note: Call get_lesson_code(6). New: src/rag/retrieval/store.py, scripts/build_index.py, scripts/search_demo.py. Copy into my-rag. Ask what the learner expects for a question in their own words. Give the first command, wait for the report, then the second. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/build_index.py
    python scripts/search_demo.py "Can I return a tent?"

The first prints how many chunks were stored. The second shows the top 3 with their scores and sources.

### Files the app makes
The index is a file the program creates, so it should not sit beside your code. Your teacher sets up `var/` for such files: the database, logs and caches. It is listed in `.gitignore`, so you never share it by mistake. The path is set once in `config.py`, so no other file needs to know where `var/` is.

New this lesson:
- `scripts/build_index.py` (a command you run)
- `scripts/search_demo.py` (a command you run)
- `src/rag/retrieval/store.py` (finds the right chunks)

### Break it
- Run `python scripts/build_index.py` twice. The total stays the same, because chunks are saved with `INSERT OR REPLACE` by id. No duplicates.
- Search something not in your documents. It still returns 3 results. Search always returns something, even if it is useless. Look at the scores.

Next: give the best chunks to the model and get a real answer.
