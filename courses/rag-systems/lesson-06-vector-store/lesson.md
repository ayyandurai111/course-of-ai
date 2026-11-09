# Lesson 6: Vector Store

Goal: Store chunks with their vectors in a file and search them by meaning.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Retrieve and Answer". Its goal, in the lesson's own words, is: "Ask a question and get an answer built from the retrieved chunks, with a list of sources." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before the index
Teacher note: Ask this one question and wait: "You search for something that is not in your documents. Will the search return nothing, or three results? Why?" A good answer: Three results. Search always returns the top k, and it cannot tell if they are useful. The scores show it. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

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
Teacher note: One test at a time. Before the unrelated search ask: "Will it return nothing, or three results?" Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
- Run `python scripts/build_index.py` twice. The total stays the same, because chunks are saved with `INSERT OR REPLACE` by id. No duplicates.
- Search something not in your documents. It still returns 3 results. Search always returns something, even if it is useless. Look at the scores.

Next: give the best chunks to the model and get a real answer.

Teacher note: Before you call save_progress, ask this one question and wait: "How many chunks do you think your documents will make, and will a simple loop be enough?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
