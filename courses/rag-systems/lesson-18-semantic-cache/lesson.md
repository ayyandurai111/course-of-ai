# Lesson 18: Semantic Cache

Goal: Reuse an answer when a new question means the same as an old one, and know when that is dangerous.

## Step 1: Same meaning, different words
Teacher note: Tell the story. Then ask: "Should 'within 14 days' and 'after 14 days' share one answer?" Wait.

Two customers ask: "How many days do I have to return a tent?" and "What is the return period for a tent?" The words differ, so the exact cache misses. But the answer is the same.

A semantic cache embeds the new question, finds the closest old question, and reuses its answer if the similarity is at least a threshold.

### The danger
"Can I return shoes within 14 days?" and "Can I return shoes after 14 days?" look almost the same to an embedding. Their answers are opposite. **A wrong cached answer is worse than a slow fresh one.**

So the threshold must be strict. At the time of writing, articles suggest about 0.85 for caching search results, but about 0.97 to 0.99 for whole answers. We start at 0.97 and tune on your own questions.

It pays off when many people repeat questions (FAQ, support). For unique questions it gives little.

### How it works
The app embeds the new question and compares it with the embeddings of old questions. If the closest one scores at or above the threshold, the app reuses its answer. If not, it does the normal work and saves the new question and answer.

### Choosing the threshold
A lower threshold means more reuse, but more risk of a wrong answer. A higher threshold is safer, but fewer questions hit. The demo prints real scores, so you can pick a value from your own questions and not from an article.

### Who may share a cache
A cached answer must be shown only to people who may read the same documents. Lesson 25 comes back to this.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we see how similar some pairs of questions score now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: See the scores
Teacher note: Call get_lesson_code(18). New: `scripts/cache_demo.py`, `SEM_THRESHOLD` in `src/rag/config.py`, `semantic_get` and `semantic_put` in `src/rag/caching/cache.py`, and layer 2 in `src/rag/pipeline.py`. Ask the learner which pair will score highest, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/cache_demo.py

It prints the similarity of three pairs and REUSE or "ask again" for each. Which pair surprised you?

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/cache_demo.py` (a command you run)

### Break it
Teacher note: Use an environment variable for the threshold. One at a time.

First, set `SEM_THRESHOLD=0.8`, run `scripts/cache_demo.py`, and look at the shoes pair. Second, set `0.999` and see which pairs are still reused. Third, run `python scripts/ask.py` with a question, then again with a reworded one, and read the `cached:` line. It shows the similarity and the old question.

Next lesson: all these caches go stale when a document changes. How do we stop that?
