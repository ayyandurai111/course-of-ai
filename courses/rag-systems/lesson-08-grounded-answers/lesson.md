# Lesson 8: Grounded Answers

Goal: Make the app say "I don't know" when the documents do not hold the answer, instead of guessing.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Hybrid Search". Its goal, in the lesson's own words, is: "Search by meaning and by exact keywords at the same time, and merge the two result lists." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before "I do not know"
Teacher note: Ask this one question and wait: "Name the two defences against guessing, and say what each one does." A good answer: The prompt rules (use only the context, cite, one fixed sentence when the answer is missing) and the score threshold that skips the model call when nothing is close. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Say I do not know
Teacher note: Call get_lesson_code(8). The changes are in src/rag/pipeline.py (`SYSTEM`, `build_messages`, `IDK`, the `MIN_SCORE` check) and src/rag/config.py (`MIN_SCORE`). Update `my-rag`. Ask the learner what they expect for nonsense words, then give the command and wait for the result.

Your teacher updates `src/rag/pipeline.py` and `src/rag/config.py` in `my-rag`. Run a nonsense question first:

    python scripts/ask.py "zzzz qqqq"

Then run one real question about your own documents. You should see the exact refusal for the first, and a cited answer for the second.

### Break it
Teacher note: One test at a time. Use the environment variable, no code edit. Before each change ask what will happen to the nonsense question. Wait for the answer each time.

First, set `MIN_SCORE=0.9` and ask the real question. Everything is refused, because no score is that high. Second, set `MIN_SCORE=0` and ask the nonsense again. Nothing is refused any more, and the prompt rules are your only defence. The right number depends on your model and documents. Lesson 15 shows how to measure it.

Next: some questions use exact words, like a code or a name, and search by meaning misses them. Lesson 9 adds keyword search.

Teacher note: Before you call save_progress, ask this one question and wait: "What should your app say when a customer asks something your documents never cover?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
