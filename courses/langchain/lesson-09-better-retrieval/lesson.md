# Lesson 9: Better Retrieval

Goal: make search better with metadata filters, keyword plus meaning search, varied results and a reranker.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Also `pip install numpy`. Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A customer asks: "Can I ship express to a PO box?" Meaning search ranks the shipping price first, because it is also about shipping. The words "PO box" are rare and exact, and meaning search is weak with exact words. A search that counts words picks the other chunk.

```python
meaning_scores = {"prices": 0.91, "po_box": 0.64}
keyword_scores = {"po_box": 4.2, "prices": 1.1}

print(max(meaning_scores, key=meaning_scores.get))
print(max(keyword_scores, key=keyword_scores.get))
```

It prints:

```text
prices
po_box
```

**Your guess:** You have two ranked lists with scores on different scales. How would you merge them? A) Add the two scores of each chunk together B) Look only at where each chunk ranks in each list C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Why does Reciprocal Rank Fusion add up 1/(k + rank) from each list, instead of adding the raw scores?" Options: A) The two score scales differ, so only the ranks can be compared fairly. B) Ranks print faster than raw scores on most terminals. C) A vector store refuses to hand out its raw scores. Right: A. Hint: 4.2 and 0.61 are not measured with the same ruler.

**Hybrid search** runs meaning search (embeddings) and keyword search (the classic method is BM25) and merges the lists. **Reciprocal Rank Fusion** (RRF) gives each chunk `1 / (60 + rank)` points from every list and adds them up.

    chunk X: rank 2 by meaning, rank 1 by keyword -> 1/62 + 1/61

### Build it: filter, BM25 and reranker
You met the five tools. These three need a few lines each. The filter works on metadata, so save some with `add_texts(docs, metadatas=[{"source": "shipping.md"}, ...])`, one for each text:

    store.similarity_search(question, k=3,
        filter=lambda d: d.metadata.get("source") == "shipping.md")

For BM25 you can use a small library, `pip install rank-bm25`. It takes each text as a list of words:

    from rank_bm25 import BM25Okapi

    bm25 = BM25Okapi([d.lower().split() for d in docs])
    keyword = bm25.get_top_n(question.lower().split(), docs, n=3)

Use `keyword` as the second ranking in the fusion loop. For the reranker, `pip install langchain-nvidia-ai-endpoints`. It reads `NVIDIA_API_KEY` itself:

    from langchain_core.documents import Document
    from langchain_nvidia_ai_endpoints import NVIDIARerank

    reranker = NVIDIARerank(model="nvidia/llama-nemotron-rerank-1b-v2",
                            top_n=2)
    found = [Document(page_content=d) for d in docs]
    best = reranker.compress_documents(found, question)

`best` holds documents, best first. If the model name is refused, pick a current reranker at build.nvidia.com.

### More detail (only if the learner asks)

Take this customer question: "Can I ship express to a PO box?" Meaning search can rank the chunk about standard shipping prices first, because it is also about shipping and is very close in meaning. The chunk that really answers ("Express orders cannot be shipped to PO boxes") can end up lower in the list. The words "PO boxes" are rare and exact, and meaning search is not good with exact words such as names, codes and numbers. Another day a customer asks in words that share nothing with the document, and only meaning search finds it. Each kind of search has a weakness. Good retrieval combines them and cleans up the list.

### Tool 1: Metadata filtering
A **metadata filter** limits the search to chunks whose metadata fits, before the ranking, for example only `source == "shipping.md"`. It is the cheapest improvement when you know which part of the data the question belongs to. The syntax depends on the vector store. The in-memory store takes a function with the parameter `filter`: it gets a `Document` and returns `True` or `False`. Most database stores take a dictionary instead. The LangChain docs note that filter syntax is specific to each vector store. A filter that is wrong hides the answer completely, so be careful with it.

### Tool 2: Keyword search with BM25
**Keyword search** counts words. **BM25** is the classic scoring method. A chunk scores higher when it contains the query's words, with three rules. A word that appears often in the chunk counts more, but the benefit slows down. A rare word counts more than a common one. And a short chunk is not punished against a long one. It has two tuning parameters: `k1` (how fast repeating a word stops helping) and `b` (how much length matters). The LangChain docs say there is no first-party BM25 retriever and recommend native hybrid search of your vector store when it has one. The course's project code writes a small BM25 by hand, so you can see it is not magic.

### Tool 3: Hybrid search and Reciprocal Rank Fusion
**Hybrid search** runs both searches and merges the lists. The raw scores cannot be added: BM25 gives numbers like 4.2 and cosine similarity gives numbers like 0.61, on different scales. But the **ranks** (1st, 2nd, 3rd) can be compared. **Reciprocal Rank Fusion** (RRF) gives each chunk `1 / (k + rank)` points from every list it appears in, and adds them up. The default `k` is 60, and it keeps a first place from dominating. A chunk that both searches like gets the most points.

### Tool 4: MMR, for varied results
Plain search can return three near-copies of the same passage. **MMR** (Maximal Marginal Relevance) first fetches `fetch_k` candidates, then picks `k` that are relevant and also different from each other. In LangChain it is `store.max_marginal_relevance_search(query, k=..., fetch_k=..., lambda_mult=...)`. The `lambda_mult` runs from 0 to 1: 1 means only relevance, 0 means maximum variety.

### Tool 5: Reranking
A **reranker** is a second, slower model that reads the question and each candidate together and orders them again. It is more exact than comparing vectors, but costs a model call per list, so you use it on a short list: fetch about 10 to 20 candidates cheaply, then rerank down to 3. In LangChain it is a "document compressor": `NVIDIARerank(model=..., top_n=3, truncate="END")` has the method `compress_documents(documents, query)`. It returns the `top_n` best documents, each with a `relevance_score` in its metadata.

### Putting it together
The `search()` function in the course's project code has one decision per tool: `mode` (vector, keyword or hybrid), `source` (the filter), `mmr`, and `rerank`. A good default for many cases is hybrid, wide, then rerank to a small number. But always measure on your own questions (the Testing lesson shows how), because the best mix depends on your documents.

### Also worth knowing
Other tools: a metadata filter (`filter=` takes a function on the in-memory store) narrows the search before ranking, and a wrong filter hides the answer. `max_marginal_relevance_search` returns varied results. A reranker such as `NVIDIARerank` reorders a short list and needs a key. The LangChain docs have no first-party BM25 retriever and recommend your vector store's native hybrid search when it has one.

### From the course's full project
The project's reranker wrapper keeps the old order if the reranker fails, because a broken ranker must not break an answer.

## Code
Teacher note: Show the code. Ask: "Two of the three lines depend on search results. Which line would stay the same if you changed the embedding model: meaning or keyword?" Stop. Then they run it.

```python
import os
from langchain_openai import OpenAIEmbeddings
from langchain_core.vectorstores import InMemoryVectorStore

embeddings = OpenAIEmbeddings(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b"),
    check_embedding_ctx_length=False,          # send plain text, not token numbers
    model_kwargs={"encoding_format": "float"})

docs = ["Express shipping costs $12.",
        "Express orders cannot be sent to a PO box.",
        "You can return a tent within 60 days."]
store = InMemoryVectorStore(embeddings)
store.add_texts(docs)
question = "Can I ship express to a PO box?"

meaning = [d.page_content for d in store.similarity_search(question, k=3)]
asked = set(question.lower().replace("?", "").split())
keyword = sorted(docs, key=lambda d: -len(asked & set(d.lower().rstrip(".").split())))

points = {}
for ranking in (meaning, keyword):
    for rank, doc in enumerate(ranking, start=1):
        points[doc] = points.get(doc, 0) + 1 / (60 + rank)

print("meaning:", meaning[0])
print("keyword:", keyword[0])
print("fused:  ", max(points, key=points.get))
```

How to read it:

- The first part embeds three documents with NVIDIA's embedding model and searches them by meaning.
- `keyword` ranks the same documents by how many words they share with the question. It is a much simpler version of BM25.
- The loop gives points by rank only, from both lists.
- The last lines show the top chunk of each list and of the merged result.

One example run (the meaning and fused lines may differ with a real model):

```text
meaning: Express orders cannot be sent to a PO box.
keyword: Express orders cannot be sent to a PO box.
fused:   Express orders cannot be sent to a PO box.
```

## Wrap
Teacher note: Ask: "Why do ranks work where raw scores do not?" One line from them. Then this teaser: "The next lesson gives the search to the agent as a tool."
