# Lesson 15: Measure Retrieval

Goal: Give your RAG app a score for retrieval quality, so you can tell if a change helps.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Measure Answers". Its goal, in the lesson's own words, is: "Score the final answers for faithfulness and correctness, using a judge model." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Feeling is not a number
Teacher note: Tell the story. Ask the learner: "How would you know if a new setting is really better?" Wait for the answer, then explain the test set.

A developer changes the chunk size from 500 to 800 characters. She asks three questions, the answers look good, and she says "it feels better". The next week a customer finds a question that now fails. She never checked the old questions again.

The fix is a test set. It is a list of real questions, and for each one, the file that holds the answer. You run it after every change and compare the score.

### Two simple scores
**hit@k** asks: is the right file in the top k results? If 7 of 8 questions find it, hit@4 is 88%.

**MRR** (mean reciprocal rank) asks: how high is the right file? First place gives 1, second gives 0.5, third gives 0.33. An MRR of 1.00 means the right file is always first.

**Measure retrieval first. If the right chunk is never found, no prompt can save the answer.**

### Building a good test set
Each item is a real question and the file that holds the answer. If you can, take questions from real users, in their own words, and do not copy them from the document. Include easy and hard questions. Twenty to fifty is a good start. Eight is only a demo.

### Reading the scores
hit@k tells you if the right file is found at all. MRR tells you how high it is. If hit is high and MRR is low, the right chunk is found but buried, so reranking may help. If hit is low, look at loading, chunking and search. After every change, run the test again and compare with the last number.

### Limits
A test set measures only what is in it. If a model drafts the questions, a person must read every one.

### Before the score
Teacher note: Ask this one question and wait: "A test set has 8 questions, and hit@4 is 88%. What does that mean?" A good answer: The right file was in the top 4 for 7 of the 8 questions. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Run the score
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(15) once). The new files are `evals/eval_set.json`, `scripts/eval_retrieval.py` and `scripts/make_eval_set.py`. Write them into `my-rag`. If the learner has their own documents, write 8 questions about them together with the learner and the file that answers each. Ask what score they expect, wait, then give the command. Never say it worked before they report. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

`scripts/eval_retrieval.py` reads `evals/eval_set.json`, runs `retrieve` for every question, and prints HIT or MISS with the rank, then both scores.

    python scripts/eval_retrieval.py

Then a stricter test, where only the top 2 results count:

    python scripts/eval_retrieval.py --k 2

`scripts/make_eval_set.py` lets the model draft one question per chunk. It is only a draft. **A person must read every question and fix or delete the bad ones.** Twenty to fifty real questions is a good start. Eight is only a demo.

### Questions that measure quality
Your test questions get their own folder, `evals/`. They are data about quality, not code, and you will edit them often.

New this lesson:
- `scripts/eval_retrieval.py` (a command you run)
- `scripts/make_eval_set.py` (a command you run)

### Break it
Teacher note: One experiment at a time. Ask for a guess first.

First, ask your teacher to change the chunking mode, run the score again, and compare. Second, ask your teacher to add one hard question, for example one that uses different words than the document. Does the score drop? Third, run with `--k 1`.

Next lesson: finding the right chunk is only half the job. Is the final answer good? We score that too.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Name three real questions for your test set, and the file that answers each." Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
