# Lesson 9: Hybrid Search

Goal: Search by meaning and by exact keywords at the same time, and merge the two result lists.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop's search works by meaning.

> **Question:** SKU 4471-B
> **Answer:** Here is some general information about orders and products.

The one chunk with that exact code is not at the top.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the product code be missed?" A) Search by meaning is weak with exact codes  B) The code is too short to store  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Keep two searches: by meaning (good with paraphrases) and by keywords (BM25, good with codes and names). Merge them by **rank**: each list gives a chunk 1/(60 + rank) points and the points are added. This is reciprocal rank fusion.

For example, rank 2 in both lists gives 1/62 + 1/62 = 0.0323. Ranks 1 and 5 give 1/61 + 1/65 = 0.0318, so the steady chunk wins.

The demo below counts matching words. Real BM25 is a few lines with a small library (`pip install rank_bm25`).

    import re
    from rank_bm25 import BM25Okapi

    def words(t):
        return re.findall(r"[a-z0-9]+", t.lower())

    bm25 = BM25Okapi([words(d) for d in docs])       # build once
    scores = bm25.get_scores(words(question))        # one score per chunk
    keyword = [i for i in range(len(docs)) if scores[i] > 0]
    keyword.sort(key=lambda i: -scores[i])

`words` splits text into lower-case words, so `SKU 4471-B` becomes `sku`, `4471`, `b`. Use it for both chunks and questions, because the library does not clean text for you. `keyword` is a ranked list to merge with the meaning list. Chunks with no match get no points. In a tiny test set, a word found in many chunks can score 0. Build `bm25` again when your chunks change. To keep the best 4 after merging: `sorted(points, key=points.get, reverse=True)[:4]`.

Teacher note: Teach the text above first. Then ask: "A chunk is 2nd in both lists, another is 1st in one and 5th in the other. Which wins?" A) The one that is 1st in one list  B) The one that is 2nd in both  C) Always a tie. Then STOP. The answer is B. If wrong, give this hint: "Add the two point values for each." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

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

## Stage 3: Code

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])

MODEL = os.environ.get("NVIDIA_MODEL", "mistralai/mistral-large-4-1t-a52b")

def ask(prompt):
    reply = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": prompt}])
    return reply.choices[0].message.content

EMBED = os.environ.get("NVIDIA_EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b")

def embed(texts, kind):
    data = client.embeddings.create(model=EMBED, input=texts,
                                    extra_body={"input_type": kind}).data
    return [d.embedding for d in data]

docs = ["SKU 4471-B: blue tent, two person.",
        "How to place an order and track products.",
        "Return rules for all products."]
question = "SKU 4471-B"

q = embed([question], "query")[0]
vectors = embed(docs, "passage")
meaning = sorted(range(3), key=lambda i: -sum(a * b for a, b in zip(q, vectors[i])))
keyword = sorted(range(3), key=lambda i: -sum(w in docs[i] for w in question.split()))

points = {}
for ranking in (meaning, keyword):
    for rank, i in enumerate(ranking, 1):
        points[i] = points.get(i, 0) + 1 / (60 + rank)

best = max(points, key=points.get)
print("BEST:", docs[best])
print("ANSWER:", ask(f"Using only this: {docs[best]}\nWhat is {question}?"))
```

How to read it:

- `meaning` ranks the chunks by embedding.
- `keyword` ranks them by exact words (a simple stand-in for BM25).
- Points come from the rank in each list, not from the raw score.

Teacher note: Show the program and "How to read it". Ask: "Which list is sure to put the chunk with the exact code first?" Then STOP. The answer: The keyword list. If wrong, give this hint: "Which search looks for the exact letters?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
BEST: SKU 4471-B: blue tent, two person.
ANSWER: SKU 4471-B is a blue tent for two people.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why merge by rank and not by score?" Then STOP. A good answer: The two scores are on different scales, so adding them lets one side dominate. If it is wrong, give this hint: "Compare the size of the two kinds of numbers." and ask: "What happens to 0.10 next to 9.0?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Reranking". Its goal is: "Fetch 20 candidates, then let a second model pick the best 4." Promise nothing beyond that.
