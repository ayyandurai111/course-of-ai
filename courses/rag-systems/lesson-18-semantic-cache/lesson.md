# Lesson 18: Semantic Cache

Goal: Reuse an answer when a new question means the same as an old one, and know when that is dangerous.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Fresh Caches and Prompt Caching". Its goal, in the lesson's own words, is: "Make sure caches never serve answers from old documents, and understand the provider's prompt caching." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before the semantic cache
Teacher note: Ask this one question and wait: "Would you use a loose threshold or a very strict one for whole answers, and why?" A good answer: Very strict. Two questions with opposite answers can look almost the same to an embedding, and a wrong cached answer is worse than a slow one. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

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

Teacher note: Before you call save_progress, ask this one question and wait: "Which two questions in your documents look alike but have opposite answers?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
