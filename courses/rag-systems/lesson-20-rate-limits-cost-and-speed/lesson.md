# Lesson 20: Rate Limits, Cost and Speed

Goal: Survive "slow down" errors, and find out where the time goes.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add retries and time each stage now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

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
Teacher note: Write the small loop file for the learner. One at a time.

First, ask your teacher to set `base=0.1` and `tries=2` in `with_retry`. Second, ask for a loop that asks 50 different questions, and run it. Watch for the "temporary error" lines. Did the app survive, or did it stop?

Next lesson: so far the app always searches once. Can it decide how to search?
