# Lesson 18: Semantic Cache

Goal: Reuse an answer when a new question means the same as an old one, and know when that is dangerous.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Fresh Caches and Prompt Caching". Its goal, in the lesson's own words, is: "Make sure caches never serve answers from old documents, and understand the provider's prompt caching." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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
A cached answer must be shown only to people who may read the same documents. The lesson "Access Control and Leaky Caches" comes back to this.

### Before the semantic cache
Teacher note: Ask this one question and wait: "Would you use a loose threshold or a very strict one for whole answers, and why?" A good answer: Very strict. Two questions with opposite answers can look almost the same to an embedding, and a wrong cached answer is worse than a slow one. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: See the scores
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(18) once). New: `scripts/cache_demo.py`, `SEM_THRESHOLD` in `src/rag/config.py`, `semantic_get` and `semantic_put` in `src/rag/caching/cache.py`, and layer 2 in `src/rag/pipeline.py`. Ask the learner which pair will score highest, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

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

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which two questions in your documents look alike but have opposite answers?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
