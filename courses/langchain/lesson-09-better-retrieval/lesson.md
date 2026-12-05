# Lesson 9: Better Retrieval

Goal: make search better with metadata filters, keyword plus meaning search, varied results and a reranker.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Agentic RAG". Its goal, in the lesson's own words, is: "turn search into a tool, so your agent decides when to search, what to search for, and whether to search again." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: When the closest meaning is the wrong answer
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Take this customer question: "Can I ship express to a PO box?" Meaning search can rank the chunk about standard shipping prices first, because it is also about shipping and is very close in meaning. The chunk that really answers ("Express orders cannot be shipped to PO boxes") can end up lower in the list. The words "PO boxes" are rare and exact, and meaning search is not good with exact words such as names, codes and numbers. Another day a customer asks in words that share nothing with the document, and only meaning search finds it. Each kind of search has a weakness. Good retrieval combines them and cleans up the list.

### Tool 1: Metadata filtering
A **metadata filter** limits the search to chunks whose metadata fits, before the ranking, for example only `source == "shipping.md"`. It is the cheapest improvement when you know which part of the data the question belongs to. The syntax depends on the vector store. The in-memory store takes a function with the parameter `filter`: it gets a `Document` and returns `True` or `False`. Most database stores take a dictionary instead. The LangChain docs note that filter syntax is specific to each vector store. A filter that is wrong hides the answer completely, so be careful with it.

### Tool 2: Keyword search with BM25
**Keyword search** counts words. **BM25** is the classic scoring method. A chunk scores higher when it contains the query's words, with three rules. A word that appears often in the chunk counts more, but the benefit slows down. A rare word counts more than a common one. And a short chunk is not punished against a long one. It has two tuning parameters: `k1` (how fast repeating a word stops helping) and `b` (how much length matters). The LangChain docs say there is no first-party BM25 retriever and recommend native hybrid search of your vector store when it has one. In this lesson we write a small BM25 ourselves, so you can see it is not magic.

### Tool 3: Hybrid search and Reciprocal Rank Fusion
**Hybrid search** runs both searches and merges the lists. The raw scores cannot be added: BM25 gives numbers like 4.2 and cosine similarity gives numbers like 0.61, on different scales. But the **ranks** (1st, 2nd, 3rd) can be compared. **Reciprocal Rank Fusion** (RRF) gives each chunk `1 / (k + rank)` points from every list it appears in, and adds them up. The default `k` is 60, and it keeps a first place from dominating. A chunk that both searches like gets the most points.

### Tool 4: MMR, for varied results
Plain search can return three near-copies of the same passage. **MMR** (Maximal Marginal Relevance) first fetches `fetch_k` candidates, then picks `k` that are relevant and also different from each other. In LangChain it is `store.max_marginal_relevance_search(query, k=..., fetch_k=..., lambda_mult=...)`. The `lambda_mult` runs from 0 to 1: 1 means only relevance, 0 means maximum variety.

### Tool 5: Reranking
A **reranker** is a second, slower model that reads the question and each candidate together and orders them again. It is more exact than comparing vectors, but costs a model call per list, so you use it on a short list: fetch about 10 to 20 candidates cheaply, then rerank down to 3. In LangChain it is a "document compressor": `NVIDIARerank(model=..., top_n=3, truncate="END")` has the method `compress_documents(documents, query)`. It returns the `top_n` best documents, each with a `relevance_score` in its metadata.

### Putting it together
The `search()` function in our code has one decision per tool: `mode` (vector, keyword or hybrid), `source` (the filter), `mmr`, and `rerank`. A good default for many cases is hybrid, wide, then rerank to a small number. But always measure on your own questions (the Testing lesson shows how), because the best mix depends on your documents.

### Before the code
Teacher note: Ask this one question and wait: "Why does Reciprocal Rank Fusion add up 1/(k + rank) from each list, instead of adding the raw scores?" Turn it into a multiple-choice question with these four options, in this order: A) The two score scales differ, so only the ranks can be compared fairly. B) Ranks print faster than raw scores on most terminals. C) A vector store refuses to hand out its raw scores. D) The value k must be equal to the number of chunks. (the right option is A; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(9) once). New: src/mylc/rag/keyword.py (BM25), fusion.py (RRF), retriever.py (the search function), rerank.py, scripts/compare_search.py and tests/test_retrieval.py; vectorstore.py and the earlier files are unchanged. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: keyword.py and fusion.py are plain Python with no LangChain (so they are easy to test), retriever.py combines the tools into search(), and rerank.py wraps NVIDIARerank and falls back gracefully if it fails. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "For 'Can I ship express to a PO box?', which method will put the Express shipping chunk first?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. If the reranker prints 'rerank failed', read the error together: the model name may be unknown to the installed langchain-nvidia-ai-endpoints (try pip install -U langchain-nvidia-ai-endpoints, or another reranker from build.nvidia.com set as RERANK_MODEL in .env). The search still works without it. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small. `src/mylc/rag/keyword.py` has the BM25 search, `src/mylc/rag/fusion.py` has the rank fusion, and `src/mylc/rag/rerank.py` wraps `NVIDIARerank` (and keeps the old order if it fails, because a broken ranker must not break an answer). `src/mylc/rag/retriever.py` has `search()`, which joins them all. `scripts/compare_search.py` asks one question four ways, so you see the lists side by side.

First the fast tests, which need no model and no key:

    pytest tests/test_retrieval.py

Then the comparison (the index from the RAG Foundations lesson must exist; run `python scripts/ingest.py` if it does not):

    python scripts/compare_search.py "Can I ship express to a PO box?"

New this lesson:
- `src/mylc/rag/keyword.py` and `fusion.py` (BM25 and rank fusion, plain Python)
- `src/mylc/rag/rerank.py` (NVIDIARerank, with a safe fallback)
- `src/mylc/rag/retriever.py` (one `search()` with filter, hybrid, MMR and rerank)
- `scripts/compare_search.py` (one question, four methods)
- `tests/test_retrieval.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, ask in words that share nothing with the document: `python scripts/compare_search.py "send my order to a post office address"`. Which method finds the right chunk, and which one fails? This is why hybrid exists.

Second, use a filter that is wrong: `python scripts/compare_search.py "Can I ship express to a PO box?" --source warranty.md`. Every method now returns only warranty chunks. The right answer is hidden. When is a filter safe to use?

Third, add `--mmr` to a broad question such as `python scripts/compare_search.py "returns" --mmr`, and compare the vector list with and without it. Are the results more varied?

### Before you go on
You now have a retrieval function you can tune, and you understand each part. The next lesson puts it behind a tool, so the agent decides when to search.

Teacher note: Before you call ship_and_next, ask this one question and wait: "For your own agent's documents, which one tool from this lesson would help most: a filter, keyword search, MMR or a reranker, and why?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
