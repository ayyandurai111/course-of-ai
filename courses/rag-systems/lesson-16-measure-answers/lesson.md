# Lesson 16: Measure Answers

Goal: Score the final answers for faithfulness and correctness, using a judge model.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we run the judge on your test questions now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Run the judge
Teacher note: Call get_lesson_code(16). New or changed: `evals/eval_set.json` (now with `reference` answers and one question with source null that should be refused), `scripts/eval_answers.py`, and `extract_json` in `src/rag/llm.py`. Update the learner's `evals/eval_set.json` with references from their own documents, and add one question their documents cannot answer. Ask what they expect, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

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
