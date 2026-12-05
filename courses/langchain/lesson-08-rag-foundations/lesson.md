# Lesson 8: RAG Foundations

Goal: let your agent answer from your own documents: load them, cut them into chunks and search them by meaning.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Better Retrieval". Its goal, in the lesson's own words, is: "make search better with metadata filters, keyword plus meaning search, varied results and a reranker." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Giving the model your documents
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

A customer asks the shop's chatbot: "Can I return a tent after 50 days?" The model has never seen this shop's rules, so it invents a polite, wrong answer. You could paste all the shop's documents into every prompt, but that is slow and costly, and it stops working when there are hundreds of pages. **RAG** (retrieval-augmented generation) fixes this. Before the model answers, your program **retrieves** the few passages that matter and puts only those in the prompt.

Building the searchable collection takes four steps: load, split, embed, store. Then search is one call.

### Step A: Document (load)
LangChain holds text in a `Document` object (from `langchain_core.documents`). It has two fields: `page_content` (the text) and `metadata` (a dictionary, for example `{"source": "shipping.md"}`). The metadata travels with the text everywhere, so an answer can say where a fact came from. LangChain has ready-made loaders for web pages, PDFs and many other sources in its integration packages. In this lesson we read plain `.md` files ourselves, so you can see that a loader only fills those two fields.

### Step B: Split into chunks
A whole document is a poor search unit: it is long and about many things. So we cut it into **chunks**. `RecursiveCharacterTextSplitter` comes from the package `langchain_text_splitters`. Its parameters:

| Parameter | What it does |
| --- | --- |
| `chunk_size` | The longest chunk. By default it counts characters |
| `chunk_overlap` | How many characters neighbouring chunks share, so a sentence at a cut is not lost |
| `add_start_index` | If `True`, each chunk's metadata gets `start_index`, its position in the file |
| `separators` | What to cut at, biggest first. The default is blank lines, then new lines, then spaces, then single characters |

The methods are `split_documents(list_of_documents)`, which keeps each document's metadata on its chunks, and `split_text(text)`, which returns plain strings. "Recursive" means it tries the biggest separator first and only goes smaller if a piece is still too long, so paragraphs stay together when possible. Too-small chunks lose context ("it expires in 7 days": what does?). Too-big chunks mix topics and waste the prompt.

### Step C: Embed
An **embedding model** turns a text into a list of numbers, a **vector**, in a way that puts texts with similar meaning close together. "Send back a tent" and "return a camping shelter" get nearby vectors even though they share no words. In LangChain it is a class with two methods. For NVIDIA it is `NVIDIAEmbeddings(model=..., truncate="END")`:

- `embed_documents(list_of_texts)` returns one vector per text. Use it for the chunks (passages).
- `embed_query(text)` returns one vector. Use it for the question. These two methods exist separately because many retrieval models treat a question and a passage differently.
- `truncate="END"` cuts a text that is too long for the model. Without it, a too-long text raises an error.

One rule matters a lot: the chunks and the question must be embedded with the **same model**. Each model builds its own "space", with its own meaning for every direction. A vector from one model has no meaning in another model's space, so the distance between them is nonsense.

### Step D: Store
A **vector store** keeps the chunks with their vectors and finds the closest ones. `InMemoryVectorStore` comes from `langchain_core.vectorstores`, and you give it the embedding object: `InMemoryVectorStore(embeddings)`. Other vector stores (databases built for this) follow the same interface, so you can change store later without rewriting the rest.

- `add_documents(chunks)` embeds the chunks and saves them.
- `similarity_search(query, k=4)` returns the `k` closest chunks as `Document`s.
- `similarity_search_with_score(query, k=4)` returns `(chunk, score)` pairs. The score is cosine similarity: higher is closer.
- `dump(path)` saves the store to a file, and `InMemoryVectorStore.load(path, embeddings)` loads it. Embedding costs time and calls, so you do it once (ingestion) and save it.

### One honest limit
A search always returns the closest chunks, even when nothing close exists. A question about kayaks in a shop that sells tents still gets three chunks, only with lower scores. Deciding when the results are good enough is part of the next lessons.

### Before the code
Teacher note: Ask this one question and wait: "Why must the chunks and the question be embedded with the same embedding model?" Turn it into a multiple-choice question with these four options, in this order: A) The API key is tied to one model and refuses all the others. B) The vector store can only remember a single model's name. C) Each model has its own space of meaning, so vectors cannot be compared across models. D) Two models would make the search slower, but still correct. (the right option is C; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(8) once). New: the sample documents in data/docs/, src/mylc/rag/loaders.py, splitter.py and vectorstore.py, scripts/ingest.py and scripts/search.py, and tests/test_rag.py; config.py gets the RAG settings (EMBED_MODEL, RERANK_MODEL, DOCS_DIR, INDEX_PATH, CHUNK_SIZE, CHUNK_OVERLAP, TOP_K) and requirements.txt gets langchain-text-splitters. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: the four small files follow the four steps: loaders.py (Document), splitter.py (chunks), vectorstore.py (embed and store), and the two scripts that use them. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "Which file will the best chunk for 'How long do I have to send back a tent?' come from?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. Tell the learner to run pip install -r requirements.txt again first, because a new package was added. If the embedding model name is refused, read the error together: names change, and the learner can pick another embedding model from build.nvidia.com and set EMBED_MODEL in .env. At the end, ask what documents THEIR agent (from set_dream_agent) should know, help the learner add one or two as .md or .txt files in data/docs, and run python scripts/ingest.py again. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The documents are four short pages from a made-up shop, Northwind Outfitters: returns, shipping, warranty and a FAQ. The code follows the four steps. `loaders.py` makes `Document`s, `splitter.py` cuts them into chunks, and `vectorstore.py` embeds and stores them. `scripts/ingest.py` runs the whole chain once and saves the index to `data/index/store.json`. `scripts/search.py` asks the store a question.

Install the new package, run the fast tests, build the index, and search:

    pip install -r requirements.txt
    pytest tests/test_rag.py
    python scripts/ingest.py
    python scripts/search.py "How long do I have to send back a tent?"

New this lesson:
- `data/docs/` (four sample documents)
- `src/mylc/rag/loaders.py`, `splitter.py` and `vectorstore.py` (load, split, embed and store)
- `scripts/ingest.py` and `scripts/search.py` (build the index, and search it)
- `tests/test_rag.py` (fast tests, no network)
- `src/mylc/config.py` (the RAG settings) and `requirements.txt` (one new package)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, search with a different wording that shares no words with the document: `python scripts/search.py "Can I give back my camping shelter?"`. Does it still find the tent chunk? This is what embeddings are for.

Second, change `CHUNK_SIZE` to 80 in `config.py`, run `python scripts/ingest.py` again, and search for the tent question. Look at the chunks: are sentences cut in the middle? Then set it back to 300 and ingest again.

Third, search for something the documents do not contain: `python scripts/search.py "Do you sell kayaks?"`. You still get three chunks. Compare the scores with the tent search. A search always answers, so a program needs a way to tell good results from poor ones.

### Before you go on
You can now turn a folder of documents into a searchable index. The next lesson makes the search better, because plain meaning search misses exact words and returns near-duplicates.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What documents would your own agent need to know, and how would you want them cut: by paragraph, by section, or by page?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
