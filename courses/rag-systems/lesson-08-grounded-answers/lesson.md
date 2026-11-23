# Lesson 8: Grounded Answers

Goal: Make the app say "I don't know" when the documents do not hold the answer, instead of guessing.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Hybrid Search". Its goal, in the lesson's own words, is: "Search by meaning and by exact keywords at the same time, and merge the two result lists." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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
If it is too high, the app refuses good questions. If it is too low, nonsense gets through to the model. The right value depends on your model and your documents. You find it by testing real questions, and the lesson "Measure Retrieval" shows how to measure it.

### Why two defences
The model can break a prompt rule. The threshold is plain code, and it always works. Together they are stronger than either one alone.

### Before "I do not know"
Teacher note: Ask this one question and wait: "Name the two defences against guessing, and say what each one does." A good answer: The prompt rules (use only the context, cite, one fixed sentence when the answer is missing) and the score threshold that skips the model call when nothing is close. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Say I do not know
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(8) once). The changes are in src/rag/pipeline.py (`SYSTEM`, `build_messages`, `IDK`, the `MIN_SCORE` check) and src/rag/config.py (`MIN_SCORE`). Update `my-rag`. Ask the learner what they expect for nonsense words, then give the command and wait for the result.

Your teacher updates `src/rag/pipeline.py` and `src/rag/config.py` in `my-rag`. Run a nonsense question first:

    python scripts/ask.py "zzzz qqqq"

Then run one real question about your own documents. You should see the exact refusal for the first, and a cited answer for the second.

### Break it
Teacher note: One test at a time. Use the environment variable, no code edit. Before each change ask what will happen to the nonsense question. Wait for the answer each time.

First, set `MIN_SCORE=0.9` and ask the real question. Everything is refused, because no score is that high. Second, set `MIN_SCORE=0` and ask the nonsense again. Nothing is refused any more, and the prompt rules are your only defence. The right number depends on your model and documents. The lesson "Measure Retrieval" shows how to measure it.

Next: some questions use exact words, like a code or a name, and search by meaning misses them. The lesson "Hybrid Search" adds keyword search.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What should your app say when a customer asks something your documents never cover?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
