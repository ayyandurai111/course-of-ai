# Lesson 8: Grounded Answers

Goal: Make the app say "I don't know" when the documents do not hold the answer, instead of guessing.

## Step 1: Rules that stop guessing
Teacher note: Tell the story, then ask the learner: "If a customer asks something your documents never mention, what should the app do?" Wait for the answer before you go on.

A team launches a support bot. A customer asks about a product the shop does not sell. The search still returns four chunks, because search always returns something. The model sees them, wants to be helpful, and invents a friendly answer. It sounds right. It is wrong.

Two defences stop this. Use both.

### Defence 1: the prompt
The system prompt (the fixed instructions sent with every question) gets four rules: use only the context, cite your sources like [1], reply with one exact sentence when the answer is missing, and mention it when two sources disagree. An exact sentence is easy for your program to check.

### Defence 2: a score threshold
Every chunk has a similarity score. If even the best chunk is below `MIN_SCORE`, nothing in the documents is close to the question. Then the app skips the model call. It answers "I don't know" at once, and it saves time and money.

**A good RAG app is allowed to say "I don't know". A wrong answer is worse than no answer.**

### The exact sentence
The refusal is one fixed sentence. Your program can check a fixed sentence easily, and users learn to recognise it. If the model words "I don't know" in its own way each time, your program cannot tell a refusal from an answer.

### Choosing the score threshold
If it is too high, the app refuses good questions. If it is too low, nonsense gets through to the model. The right value depends on your model and your documents. You find it by testing real questions, and Lesson 15 shows how to measure it.

### Why two defences
The model can break a prompt rule. The threshold is plain code, and it always works. Together they are stronger than either one alone.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we teach the app to say "I don't know" now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Say I do not know
Teacher note: Call get_lesson_code(8). The changes are in src/rag/pipeline.py (`SYSTEM`, `build_messages`, `IDK`, the `MIN_SCORE` check) and src/rag/config.py (`MIN_SCORE`). Update `my-rag`. Ask the learner what they expect for nonsense words, then give the command and wait for the result.

Your teacher updates `src/rag/pipeline.py` and `src/rag/config.py` in `my-rag`. Run a nonsense question first:

    python scripts/ask.py "zzzz qqqq"

Then run one real question about your own documents. You should see the exact refusal for the first, and a cited answer for the second.

### Break it
Teacher note: One test at a time. Use the environment variable, no code edit.

First, set `MIN_SCORE=0.9` and ask the real question. Everything is refused, because no score is that high. Second, set `MIN_SCORE=0` and ask the nonsense again. Nothing is refused any more, and the prompt rules are your only defence. The right number depends on your model and documents. Lesson 15 shows how to measure it.

Next: some questions use exact words, like a code or a name, and search by meaning misses them. Lesson 9 adds keyword search.
