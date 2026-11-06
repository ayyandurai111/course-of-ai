# Lesson 15: Measure Retrieval

Goal: Give your RAG app a score for retrieval quality, so you can tell if a change helps.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we score your retrieval now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Run the score
Teacher note: Call get_lesson_code(15). The new files are `evals/eval_set.json`, `scripts/eval_retrieval.py` and `scripts/make_eval_set.py`. Write them into `my-rag`. If the learner has their own documents, write 8 questions about them together with the learner and the file that answers each. Ask what score they expect, wait, then give the command. Never say it worked before they report. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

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
