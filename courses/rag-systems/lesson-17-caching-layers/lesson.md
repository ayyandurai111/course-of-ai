# Lesson 17: Caching Layers

Goal: Stop paying twice for the same work by caching embeddings and exact answers.

## Step 1: The same question, again
Teacher note: Tell the story. Ask the learner which place in the app they would cache first, then wait.

A support team sees the same question every morning: "What is your return policy?" Each time the app embeds it, searches, and asks the model. Same work, same cost, same wait.

### Six places to cache
A RAG app can remember results in several places: (0) the chunk embeddings, which is the index itself, (1) the question embedding, (2) the retrieval result, (3) the rerank result, (4) the finished prompt, (5) the final answer. The provider also has its own prompt caching. That is different, and Lesson 19 covers it.

Every cache entry needs three things: a key, a time to live (TTL, how long it may be used), and a way it can go stale. The final answer saves the most, and it is also the most risky: an old answer can be wrong.

### The key rule
**Everything that changes the result must be in the key.** If the model or the number of chunks is not in the key, you may serve an answer made with different settings.

We build two layers now. Embeddings: key is model, kind and text, TTL 30 days. Exact answers: key is the cleaned question, k, mode and model, TTL 1 day.

### What goes into a key
A key holds everything that changes the result. For a question embedding that is the model, the kind of text and the text. For an exact answer it is also the number of chunks, the mode and the model. If one of these is missing from the key, an answer made with one setting can be served for another.

### Time to live
Every entry expires after its time to live. A short time gives fresher results but more misses. A long time saves more, but an old answer can be wrong if documents change (Lesson 19 deals with this).

### Where caches pay off
They pay off when many people ask the same things, such as an FAQ or a support desk. For questions that are always new, they save little.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add the cache and ask the same question twice now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Run it twice
Teacher note: Call get_lesson_code(17). New: `src/rag/caching/cache.py`. Changed: `src/rag/retrieval/embed.py` (cached), `src/rag/pipeline.py` (exact answer cache, `use_cache`), `scripts/eval_answers.py` (uses `use_cache=False`, so the judge sees fresh answers), `scripts/ask.py` (prints cache stats). Ask what the learner expects on the second run, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/ask.py "How long do I have to return a tent?"

Run the same command again. The second time should print `cached: exact` and be much faster. The cache lives in a SQLite file, `var/cache.db`.

### Caches get a package
Caching gets its own package, `src/rag/caching/`. Caches have their own rules, such as how long to keep an answer and when to clear it, and they will grow in the next lessons.

New this lesson:
- `src/rag/caching/cache.py` (caches)

### Break it
Teacher note: One at a time. Ask for a guess.

First, change one letter in the question. The cache misses, because the key is different. Second, delete `var/cache.db` and run again. Third, think: if a document changes today, what does the cache still say tomorrow? Write the answer down.

Next lesson: a question with different words but the same meaning still misses. Can we match meaning?
