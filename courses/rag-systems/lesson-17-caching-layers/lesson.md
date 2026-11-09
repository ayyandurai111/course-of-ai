# Lesson 17: Caching Layers

Goal: Stop paying twice for the same work by caching embeddings and exact answers.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Semantic Cache". Its goal, in the lesson's own words, is: "Reuse an answer when a new question means the same as an old one, and know when that is dangerous." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before the cache
Teacher note: Ask this one question and wait: "If the model or k is not in the cache key, what can go wrong?" A good answer: You may serve an answer that was made with different settings. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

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

Teacher note: Before you call save_progress, ask this one question and wait: "Which question will your users ask again and again, and how long may its answer be reused?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
