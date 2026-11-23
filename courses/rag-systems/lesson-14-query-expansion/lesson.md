# Lesson 14: Query Expansion

Goal: Search with several rewordings of a question, or with an invented answer, to find more.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Measure Retrieval". Its goal, in the lesson's own words, is: "Give your RAG app a score for retrieval quality, so you can tell if a change helps." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Two clever tricks
Teacher note: Tell the story. Ask the learner for a short or vague question they might ask about their documents. Wait.

A user types: "stuff broke, money back?" The documents say "defective items" and "refund". Few words match, and the question is short and vague. Two tricks help.

### Multi-query
The model writes 3 other ways to ask the same question. We search with all 4 and merge the lists with reciprocal rank fusion.

### HyDE
HyDE means hypothetical document embeddings. The model writes a short fake answer. It may be wrong, and that is fine. We search with it as a passage, because an answer looks more like a document than a question does.

**If the question does not look like the documents, change the question.**

The cost: extra model calls and more waiting. Use them for short, vague questions or when users use other words than your documents. A clear question gains nothing.

### Multi-query in more detail
The model writes 3 other ways to ask the same thing. All 4 questions are searched. The 4 result lists are merged with reciprocal rank fusion (the lesson "Hybrid Search"). A chunk that shows up in several lists rises to the top.

### HyDE in more detail
The model writes a short pretend answer. It may be wrong. We embed the pretend answer as a passage and use it to search. It works because an answer looks more like your documents, in style and in words, than a short question does. The pretend answer is used only for searching. It is never a source.

### Which one to choose
Multi-query helps when the question is vague or uses other words than your documents. HyDE helps when the question is very short. Both add model calls and waiting. If your questions are already clear, skip both.

### Before the two tricks
Teacher note: Ask this one question and wait: "When would multi-query or HyDE not help?" A good answer: For a clear, exact question. They only add calls and waiting. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Try both
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(14) once). New: `query.multi_query`, `query.hyde`, `rag.retrieve(mode=...)`, `ask.py --multi / --hyde`. Update `my-rag`. Ask which one the learner expects to win. Give the commands and wait.

Your teacher updates `src/rag/retrieval/query.py`, `src/rag/pipeline.py` and `scripts/ask.py`. Run both:

    python scripts/ask.py --multi "your vague question"
    python scripts/ask.py --hyde "your vague question"

Compare the Sources with a plain `python scripts/ask.py "your vague question"`.

### Break it
Teacher note: One test at a time. Before using `--multi` on a clear question ask whether it will help. Wait for the answer each time.

First, use a clear, exact question with `--multi`. You probably gain nothing and wait longer. Second, use a very vague one and see if the Sources get better. Keep what helps on your own questions. The lesson "Measure Retrieval" shows how to measure this, instead of guessing.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Write one short, vague question that your users might really type." Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
