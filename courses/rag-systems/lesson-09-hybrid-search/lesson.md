# Lesson 9: Hybrid Search

Goal: Search by meaning and by exact keywords at the same time, and merge the two result lists.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Reranking". Its goal, in the lesson's own words, is: "Fetch 20 candidates, then let a second model pick the best 4." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The code that search could not find
Teacher note: Tell the story. Ask the learner for one thing in their own documents that people search for by exact name (a code, a product, an acronym), then wait.

A customer types "SKU 4471-B". Search by meaning turns that into numbers and returns general text about orders and products. The one chunk that holds the exact code is not at the top, because a code has no "meaning" to compare.

### Two searches, two strengths
Search by meaning is good with paraphrases: "give back" finds "return". It is weak with exact names, codes and acronyms. Keyword search is the opposite. We use BM25, a classic scoring method: a chunk scores higher when it contains the question's rare words.

### Merge with rank, not score
The two searches give scores on different scales, so you cannot just add them. Reciprocal rank fusion (RRF) uses only the position: each list gives a chunk 1/(60 + rank) points, and the points are added. A chunk that is high in either list wins.

**Hybrid search, meaning plus keywords, is the usual default in production.**

### BM25 in plain words
BM25 counts how often the words of the question appear in a chunk. A rare word, such as a product code, counts for more than a common word like "the". A short chunk that holds the word scores higher than a long chunk that mentions it once.

### Merging with a small example
Chunk A is 1st in the meaning list and 5th in the keyword list. Chunk B is 2nd in both lists. Each list gives a chunk 1 divided by (60 plus its rank). A gets 1/61 + 1/65, about 0.0318. B gets 1/62 + 1/62, about 0.0323. B wins, because it is high in both lists.

### When hybrid helps
It helps when users type codes, names or acronyms. It also helps when they use their own words. If all your documents and questions are plain, natural sentences, the gain is small, but so is the cost.

### Before hybrid search
Teacher note: Ask this one question and wait: "Why can we not just add the meaning score and the keyword score together?" A good answer: They are on different scales, so we merge by rank (RRF), not by score. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build and run hybrid search
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(9) once). New: src/rag/retrieval/bm25.py. Changed: src/rag/pipeline.py (`rrf`, hybrid `retrieve`, `relevant`). Update `my-rag`. Ask which chunk the learner expects to win, then give the command and wait. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

BM25 is rebuilt for every question. That is fine for a small collection. Your teacher adds `src/rag/retrieval/bm25.py` and updates `src/rag/pipeline.py`. Run a question that uses exact words. With the sample documents:

    python scripts/ask.py "express shipping PO box"

With your own documents, use a question that contains a name or code. Check the Sources list.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `src/rag/retrieval/bm25.py` (finds the right chunks)

### Break it
Teacher note: One test at a time. Ask what they expect first.

First, ask for a made-up code word that appears in only one of your files, and see if that file is found. Second, ask a question that shares no words with your documents. Only search by meaning can answer, and the score check from the lesson "Grounded Answers" still applies.

Next: the top 4 are still chosen by rough scores. The lesson "Reranking" adds a second model that reads more carefully.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is one exact name, code or acronym in your documents that people search for?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
