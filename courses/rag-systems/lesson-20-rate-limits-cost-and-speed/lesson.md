# Lesson 20: Rate Limits, Cost and Speed

Goal: Survive "slow down" errors, and find out where the time goes.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Agentic RAG". Its goal, in the lesson's own words, is: "Let the app decide how to search, and say "I don't know" when it still finds nothing." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

## Step 1: Too fast
Teacher note: Tell the story. Ask what the app should do on a 429 error. Wait.

A developer runs 50 test questions in a loop. After 30 of them, the app crashes with HTTP 429. That means "too many requests, slow down". Free tiers have limits, and they can change, so check the site.

### Wait, then try again
The fix is a retry. Wait 1 second, then 2, then 4, then 8, with a small random extra (jitter) so many clients do not retry together. **Retry only temporary errors: 429, 5xx and timeouts. Never retry a 401 or 400, because the same call will fail again.**

Caching also helps. A cached answer makes no call at all.

### Retry in detail
Wait 1 second, then 2, then 4, then 8. Add a small random extra (jitter). Stop after a few tries and show a clear message. Retry only temporary errors.

### Where the time goes
A question passes through stages: embed the question, search, rerank (if it is on), rewrite or expand (if it is on), and generate the answer. Usually the model's answer takes the longest. Measure each stage before you change anything, because the slow part is often not the one you expect.

### Ways to save time and money
Cache more. Send fewer chunks. Use a smaller model. Skip reranking or expansion for easy questions. Streaming (showing words as they arrive) makes the app feel faster, but we do not build it here.

### Before the retries
Teacher note: Ask this one question and wait: "Which errors should you retry, and which never?" A good answer: Retry temporary ones: 429, 5xx and timeouts. Never retry a 401 or a 400, because the same call fails again. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Measure before you optimise
Teacher note: Call get_lesson_code(20). New: `src/rag/retry.py` (`with_retry`), `src/rag/observability/timer.py`, retry wrappers in `src/rag/llm.py`, `src/rag/retrieval/embed.py` and `src/rag/retrieval/rerank.py`, `timings` in `src/rag/pipeline.py`, and stage times printed by `scripts/ask.py`. Ask which stage the learner thinks is slowest, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/ask.py "How long do I have to return a tent?"

It prints the time per stage in milliseconds: embed, retrieve, generate. Usually generate is the slowest. Run it with a new question, because a cached answer shows no stage times.

### Helpers many files use
Two helpers arrive that many files use. `src/rag/retry.py` sits at the package root, because any module may need it. `src/rag/observability/timer.py` starts a package for watching the app. Tracing joins it in lesson 27.

New this lesson:
- `src/rag/observability/timer.py` (watching the app)
- `src/rag/retry.py` (shared by the whole package)

### Break it
Teacher note: Write the small loop file for the learner. One at a time. Before the loop of 50 questions ask: "Will the app survive, or stop?" Wait for the answer each time.

First, ask your teacher to set `base=0.1` and `tries=2` in `with_retry`. Second, ask for a loop that asks 50 different questions, and run it. Watch for the "temporary error" lines. Did the app survive, or did it stop?

Next lesson: so far the app always searches once. Can it decide how to search?

Teacher note: Before you call save_progress, ask this one question and wait: "Which stage of your app do you expect to be the slowest? Measure it and see." Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
