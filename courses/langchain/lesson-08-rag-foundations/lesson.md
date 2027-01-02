# Lesson 8: RAG Foundations

Goal: let your agent answer from your own documents: load them, cut them into chunks and search them by meaning.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Also `pip install langchain-text-splitters numpy`. Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A customer asks the shop's chatbot: "Can I return a tent after 50 days?" The model has never seen this shop's rules, so it invents a polite, wrong answer. Pasting every document into every prompt is slow and costly. A plain word search does not help either.

```python
docs = ["You can return a tent within 60 days.", "Express shipping costs $12."]
question = "Can I send back my camping shelter?"

print([d for d in docs if "shelter" in d])
```

It prints:

```text
[]
```

**Your guess:** What should the program give the model? A) All of the shop's documents, every time B) Only the few passages that mean something close to the question C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Why must the chunks and the question be embedded with the same embedding model?" Options: A) The API key is tied to one model and refuses all the others. B) The vector store can only remember a single model's name. C) Each model has its own space of meaning, so vectors from different models cannot be compared. Right: C. Hint: each model gives its own meaning to every number.

**RAG** means your program first retrieves the few passages that matter, then puts only those in the prompt. An **embedding model** turns text into a list of numbers, so texts with similar meaning are close. You split the documents into chunks, embed and store them once, then search.

    documents -> chunks -> vectors -> store
    question  -> vector  -> closest chunks -> prompt -> answer

### Build it: from files to a saved index
Here are the four steps in code, for `.md` files in a folder named `docs`. `embeddings` is the object from the Code sample.

    from pathlib import Path
    from langchain_core.documents import Document
    from langchain_text_splitters import RecursiveCharacterTextSplitter

    docs = [Document(page_content=p.read_text(), metadata={"source": p.name})
            for p in Path("docs").glob("*.md")]
    cut = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    store = InMemoryVectorStore(embeddings)
    store.add_documents(cut.split_documents(docs))
    store.dump("index.json")

Later, load it with `InMemoryVectorStore.load("index.json", embeddings)`. If the folder name is wrong, the list is empty and searches find nothing.

### More detail (only if the learner asks)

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
An **embedding model** turns a text into a list of numbers, a **vector**, in a way that puts texts with similar meaning close together. "Send back a tent" and "return a camping shelter" get nearby vectors even though they share no words. In LangChain it is a class with two methods. For NVIDIA this course uses `OpenAIEmbeddings` with NVIDIA's `base_url` and the model `nvidia/nemotron-3.5-embed-1b`:

- `embed_documents(list_of_texts)` returns one vector per text. Use it for the chunks (passages).
- `embed_query(text)` returns one vector. Use it for the question. These two methods exist separately because many retrieval models treat a question and a passage differently.
- `truncate="END"` cuts a text that is too long for the model. Without it, a too-long text raises an error. With `OpenAIEmbeddings` you send it as `model_kwargs={"extra_body": {"truncate": "END"}}`.

One rule matters a lot: the chunks and the question must be embedded with the **same model**. Each model builds its own "space", with its own meaning for every direction. A vector from one model has no meaning in another model's space, so the distance between them is nonsense.

### Step D: Store
A **vector store** keeps the chunks with their vectors and finds the closest ones. `InMemoryVectorStore` comes from `langchain_core.vectorstores`, and you give it the embedding object: `InMemoryVectorStore(embeddings)`. Other vector stores (databases built for this) follow the same interface, so you can change store later without rewriting the rest.

- `add_documents(chunks)` embeds the chunks and saves them.
- `similarity_search(query, k=4)` returns the `k` closest chunks as `Document`s.
- `similarity_search_with_score(query, k=4)` returns `(chunk, score)` pairs. The score is cosine similarity: higher is closer.
- `dump(path)` saves the store to a file, and `InMemoryVectorStore.load(path, embeddings)` loads it. Embedding costs time and calls, so you do it once (ingestion) and save it.

### One honest limit
A search always returns the closest chunks, even when nothing close exists. A question about kayaks in a shop that sells tents still gets three chunks, only with lower scores. Deciding when the results are good enough is part of the next lessons.

### Also worth knowing
Real meaning search needs a real embedding model; the Code sample uses NVIDIA's. A search always returns the closest chunks, even when nothing close exists. `dump(path)` and `load` save the index so you embed only once.

### From the course's full project
Experiments: search for a tent rule with words the document does not use. Does it still find the tent chunk? Then make the chunk size very small and look: are sentences cut in the middle?

## Code
Teacher note: Show the code. Ask: "Which part of the two documents will the chat model get to see?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from langchain_core.vectorstores import InMemoryVectorStore

embeddings = OpenAIEmbeddings(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b"),
    check_embedding_ctx_length=False,          # send plain text, not token numbers
    model_kwargs={"encoding_format": "float"})
model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)

store = InMemoryVectorStore(embeddings)
store.add_texts(["You can return a tent within 60 days.",
                 "Express shipping costs $12."])

question = "Can I send back my camping shelter?"
passage = store.similarity_search(question, k=1)[0].page_content
print("found:", passage)
prompt = f"Answer only from this shop rule: {passage}\nQuestion: {question}"
print("answer:", model.invoke(prompt).content)
```

How to read it:

- `OpenAIEmbeddings` pointed at NVIDIA turns text into vectors.
- `add_texts` embeds each document once and stores it.
- `similarity_search(question, k=1)` embeds the question and returns the closest document.
- The prompt carries only that passage to the chat model.
- `check_embedding_ctx_length=False` and `encoding_format="float"` make `OpenAIEmbeddings` send and receive what NVIDIA's API expects.
- `add_texts` is like `add_documents`, but you give it plain strings.

One example run (your wording may differ):

```text
found: You can return a tent within 60 days.
answer: Yes. You can return a tent within 60 days.
```

## Wrap
Teacher note: Ask: "Why does the prompt carry the closest document with the question?" One line from them. Then this teaser: "The next lesson makes the search better with filters, keywords and reranking."
