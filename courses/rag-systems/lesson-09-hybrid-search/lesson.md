# Lesson 9: Hybrid Search

Goal: Search by meaning and by exact keywords at the same time, and merge the two result lists.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add keyword search next to search by meaning now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build and run hybrid search
Teacher note: Call get_lesson_code(9). New: src/rag/retrieval/bm25.py. Changed: src/rag/pipeline.py (`rrf`, hybrid `retrieve`, `relevant`). Update `my-rag`. Ask which chunk the learner expects to win, then give the command and wait. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

BM25 is rebuilt for every question. That is fine for a small collection. Your teacher adds `src/rag/retrieval/bm25.py` and updates `src/rag/pipeline.py`. Run a question that uses exact words. With the sample documents:

    python scripts/ask.py "express shipping PO box"

With your own documents, use a question that contains a name or code. Check the Sources list.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `src/rag/retrieval/bm25.py` (finds the right chunks)

### Break it
Teacher note: One test at a time. Ask what they expect first.

First, ask for a made-up code word that appears in only one of your files, and see if that file is found. Second, ask a question that shares no words with your documents. Only search by meaning can answer, and the score check from lesson 8 still applies.

Next: the top 4 are still chosen by rough scores. Lesson 10 adds a second model that reads more carefully.
