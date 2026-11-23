# Lesson 16: Measure Answers

Goal: Score the final answers for faithfulness and correctness, using a judge model.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Caching Layers". Its goal, in the lesson's own words, is: "Stop paying twice for the same work by caching embeddings and exact answers." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Found is not the same as answered well
Teacher note: Tell the story, then ask: "Who should check 100 answers, you or a model?" Wait, then explain the judge and its limits.

A team sees a perfect retrieval score. But users still complain. The right chunk was found, and the model still added a sentence that was not in the document. Retrieval scores cannot see that.

### Two questions about every answer
**Faithful:** is every claim in the answer supported by the retrieved text? This is the check for made-up facts (hallucination). "I don't know" counts as faithful.

**Correct:** does the answer agree with a reference answer that a person wrote?

We ask a second model call, the judge, to grade both. It reads the question, the reference, the chunks and the answer, and replies with JSON.

### The judge is not perfect
A judge can be too kind, can like long answers, and can repeat a mistake of the first model. **Read a sample of its reasons by hand. Judge the judge.**

### How the judge works
For each test question, the app gets an answer. Then it makes a second call. The judge reads the question, the reference answer, the chunks and the answer, and replies in JSON with faithful, correct and a short reason. One test question has no answer in your documents, to check that "I don't know" works.

### Reading the results
If faithful is low, the model adds things that are not in the chunks, so tighten the prompt. If correct is low but faithful is high, the right chunk was probably not found, or the reference answer is out of date. The two scores point to different fixes.

### Limits
A judge can be too kind, or like long answers. Read a sample of its reasons by hand. It also makes one or two extra calls per question, so a free tier may say 429 and ask you to wait.

### Before the judge
Teacher note: Ask this one question and wait: "A judge model can be wrong too. How do you check the judge?" A good answer: Read a sample of its reasons by hand. Judge the judge. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Run the judge
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(16) once). New or changed: `evals/eval_set.json` (now with `reference` answers and one question with source null that should be refused), `scripts/eval_answers.py`, and `extract_json` in `src/rag/llm.py`. Update the learner's `evals/eval_set.json` with references from their own documents, and add one question their documents cannot answer. Ask what they expect, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

`extract_json` finds the JSON inside the judge's reply, even if the model adds extra words. If it finds nothing, the answer is counted as a failure.

    python scripts/eval_answers.py

Each line shows faithful, correct and a short reason. At the end you get two percentages. This makes one or two model calls per question, so it takes a little while on a free tier. If you see HTTP 429, wait and try again.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/eval_answers.py` (a command you run)

### Break it
Teacher note: One at a time. Ask the learner to predict the result.

First, ask your teacher to change one reference answer to a wrong one. Correctness should drop, faithfulness should not. Second, read every reason and find one you disagree with. Third, check that the question with no answer was refused ("I don't know" is the right answer there).

Next lesson: asking the same thing twice costs time and money. Let us remember answers.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which question in your test set should the app refuse to answer?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
