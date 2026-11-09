# Lesson 10: Reranking

Goal: Fetch 20 candidates, then let a second model pick the best 4.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Contextual Chunks". Its goal, in the lesson's own words, is: "Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

## Step 1: Fast and rough, then slow and sharp
Teacher note: Tell the idea as a short story. Ask the learner why not use the sharper method on every chunk, then wait.

A developer reads a pile of 500 CVs. First she scans each one for 10 seconds and makes a pile of 20. Then she reads those 20 carefully and picks 4. Nobody reads all 500 carefully.

Your search works the same way. Embeddings turn the question and each chunk into numbers separately. This is fast but rough. A reranker (a cross-encoder) reads the question and one chunk together, so it sees how they fit. This is sharper but slower.

**Go wide first (20 candidates), then narrow (4).**

### Fail safe
The reranker is a call to NVIDIA's servers, and it can fail. If it does, the code prints a short note and keeps the old order. A broken ranker must not break your answers.

### How a reranker is different
An embedding turns each chunk into numbers once, ahead of time, without seeing any question. That is why search is fast. A reranker takes the question and one chunk together and says how well they fit. It must run again for every pair, so it is slow. That is why we use it only on 20 candidates, not on every chunk.

### Choosing the numbers
20 candidates and then the best 4 is a starting point. If the right chunk is often ranked 25th by search, the reranker never sees it, so widen the first step. If the prompt feels noisy, keep fewer at the end.

### The cost
It is one extra call to a server for every question, and a little more waiting. If the call fails, the code keeps the old order.

### Before the reranker
Teacher note: Ask this one question and wait: "If the reranker's server is down, what should your app do?" A good answer: Print a short note and keep the old order. A broken ranker must not break the answers. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Add the reranker
Teacher note: Call get_lesson_code(10). New: src/rag/retrieval/rerank.py. Changed: src/rag/pipeline.py (retrieve 20, rerank to k). Update `my-rag`. Ask the learner to guess if the answer will change, then give the command and wait. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Your teacher adds `src/rag/retrieval/rerank.py` and updates `src/rag/pipeline.py`. The model name and address are in `src/rag/config.py`. The reranker is Nemotron 3.5 Rerank 8B (`nvidia/nemotron-3.5-rerank-8b`). Its page, with Python example code: https://build.nvidia.com/nvidia/nemotron-3_5-rerank-8b?snippet_tab=Python. At the time of writing they are free to try, but names and limits can change. Run:

    python scripts/ask.py "your question about your documents"

Compare the Sources with lesson 9. Is the best chunk now first?

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `src/rag/retrieval/rerank.py` (finds the right chunks)

### Break it
Teacher note: One test at a time. Put everything back after each one. Before breaking the reranker ask: "Will the app still answer?" Wait for the answer each time.

First, set `RERANK_URL` to a wrong address and ask again. You should see the fallback note and still get an answer. Second, ask your teacher to change `top_n` and see how the Sources change.

Do not keep a reranker just because it sounds good. It adds a call and some delay. Lesson 15 measures if it helps on your questions.

Next: even a good chunk can be unclear alone. Lesson 11 fixes that.

Teacher note: Before you call save_progress, ask this one question and wait: "On your documents, would you keep a reranker? What would you measure to decide?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
