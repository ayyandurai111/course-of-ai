# Lesson 8: RAG Foundations

Goal: let your agent answer from your own documents: load them, cut them into chunks and search them by meaning.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain langchain-text-splitters numpy`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A customer asks the shop's chatbot: "Can I return a tent after 50 days?" The model has never seen this shop's rules, so it invents a polite, wrong answer. Pasting every document into every prompt is slow and costly.

```python
docs = ["You can return a tent within 60 days.", "Express shipping costs $12."]
question = "Can I send back my camping shelter?"

print([d for d in docs if "shelter" in d])
```

It prints:

```text
[]
```

**Your guess:** How would you find the right passage when the words are different?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Why must the chunks and the question be embedded with the same embedding model?" Options: A) The API key is tied to one model and refuses all the others. B) The vector store can only remember a single model's name. C) Each model has its own space of meaning, so vectors cannot be compared across models. D) Two models would make the search slower, but still correct. Right: C. Hint: each model gives its own meaning to every number.

RAG means your program first retrieves the few passages that matter, then puts only those in the prompt. An embedding model turns text into a list of numbers, so texts with similar meaning are close. You load, split, embed and store once, then search.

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

### Also worth knowing
Real meaning search needs a real embedding model, for example `NVIDIAEmbeddings`, which needs an NVIDIA key; the toy class here only knows a few words. A search always returns the closest chunks, even when nothing close exists. `dump(path)` and `load` save the index so you embed only once.

### From the course's full project
Experiments: search for a tent rule with words the document does not use. Does it still find the tent chunk? Then make the chunk size very small and look: are sentences cut in the middle?

## Code
Teacher note: Show the code. Ask: "Which text will the search print first?" Stop. Then they run it.

```python
from langchain_core.embeddings import Embeddings
from langchain_core.vectorstores import InMemoryVectorStore

class ToyEmbeddings(Embeddings):   # stand-in for an embedding model: no API key
    topics = [{"return", "send", "back"}, {"tent", "tents", "shelter"},
              {"ship", "shipping", "express", "delivery"}]

    def embed_query(self, text):
        words = text.lower().replace("?", "").replace(".", "").split()
        return [sum(w in topic for w in words) + 0.01 for topic in self.topics]

    def embed_documents(self, texts):
        return [self.embed_query(t) for t in texts]

store = InMemoryVectorStore(ToyEmbeddings())
store.add_texts(["You can return a tent within 60 days.",
                 "Express shipping costs $12."])

for doc in store.similarity_search("Can I send back my camping shelter?", k=2):
    print(doc.page_content)
```

Expected:

```text
You can return a tent within 60 days.
Express shipping costs $12.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: look at one number in the splitter. Do not show the answer below until they have tried twice.

Documents are cut into chunks before they are stored. Here the chunks are too small: the best chunk about tents no longer says how many days.

```python
from langchain_core.embeddings import Embeddings
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_text_splitters import RecursiveCharacterTextSplitter

class ToyEmbeddings(Embeddings):   # stand-in for an embedding model: no API key
    topics = [{"return", "send", "back"}, {"tent", "tents", "shelter"},
              {"ship", "shipping", "express", "delivery"}]

    def embed_query(self, text):
        words = text.lower().replace("?", "").replace(".", "").split()
        return [sum(w in topic for w in words) + 0.01 for topic in self.topics]

    def embed_documents(self, texts):
        return [self.embed_query(t) for t in texts]

page = "You can return a tent to the shop within 60 days of the day you bought it."
splitter = RecursiveCharacterTextSplitter(chunk_size=30, chunk_overlap=0)

store = InMemoryVectorStore(ToyEmbeddings())
store.add_texts(splitter.split_text(page))
print(store.similarity_search("return a tent", k=1)[0].page_content)
```

It prints:

```text
You can return a tent to the
```

Answer (for the teacher):

```python
splitter = RecursiveCharacterTextSplitter(chunk_size=200, chunk_overlap=0)
```

With the fix it prints:

```text
You can return a tent to the shop within 60 days of the day you bought it.
```

## Wrap
Teacher note: Ask: "Why must the chunks and the question use the same embedding model?" One line from them. Then this teaser: "The next lesson makes the search better with filters, keywords and reranking."
