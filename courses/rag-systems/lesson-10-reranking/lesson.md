# Lesson 10: Reranking

Goal: Fetch 20 candidates, then let a second model pick the best 4.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add the reranker now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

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
Teacher note: One test at a time. Put everything back after each one.

First, set `RERANK_URL` to a wrong address and ask again. You should see the fallback note and still get an answer. Second, ask your teacher to change `top_n` and see how the Sources change.

Do not keep a reranker just because it sounds good. It adds a call and some delay. Lesson 15 measures if it helps on your questions.

Next: even a good chunk can be unclear alone. Lesson 11 fixes that.
