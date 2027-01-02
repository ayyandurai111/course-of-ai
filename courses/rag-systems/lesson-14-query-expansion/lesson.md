# Lesson 14: Query Expansion

Goal: Search with several rewordings of a question, or with an invented answer, to find more.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A user types a short, rough question.

> **Question:** stuff broke, money back?
> **Answer:** I don't know.

The documents do cover it, under 'defective items' and 'refund'.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the app not know?" A) The user's words differ from the document's words  B) There is no document  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Change the question. **Multi-query**: the model writes 3 other ways to ask it, we search with all 4 and merge. **HyDE**: the model writes a short pretend answer and we search with that, because it looks more like a document.

For example, "stuff broke, money back?" can be reworded as "refund for a defective item", which matches the documents better.

Both tricks end in a normal search. For multi-query, merge the ranked lists with the rank points from lesson "Hybrid Search":

    def merge(rankings):
        points = {}
        for ranking in rankings:
            for rank, item in enumerate(ranking, 1):
                points[item] = points.get(item, 0) + 1 / (60 + rank)
        return sorted(points, key=points.get, reverse=True)

    rankings = [search_ids(v) for v in embed(queries, "query")]
    best = merge(rankings)[:4]

`search_ids(v)` stands for your vector search, returning chunk ids, best first. The demo below uses a set, which removes repeats but loses the order.

HyDE needs two lines before the search:

    pretend = ask(f"Write a short, likely answer to this question:\n{question}")
    vector = embed([pretend], "passage")[0]

Search with `vector`, but put the real `question` in the final prompt. A model may number its lines even when told not to, so print `queries` and check them.

Teacher note: Teach the text above first. Then ask: "When do these tricks help least?" A) The question is vague  B) The question is very short  C) The question is already clear and exact. Then STOP. The answer is C. If wrong, give this hint: "Both tricks fix a mismatch." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A user types: "stuff broke, money back?" The documents say "defective items" and "refund". Few words match, and the question is short and vague. Two tricks help.

### Multi-query
The model writes 3 other ways to ask the same question. We search with all 4 and merge the lists with reciprocal rank fusion.

### HyDE
HyDE means hypothetical document embeddings. The model writes a short fake answer. It may be wrong, and that is fine. We search with it as a passage, because an answer looks more like a document than a question does.

**If the question does not look like the documents, change the question.**

The cost: extra model calls and more waiting. Use them for short, vague questions or when users use other words than your documents. A clear question gains nothing.

### Multi-query in more detail
The model writes 3 other ways to ask the same thing. All 4 questions are searched. The 4 result lists are merged with reciprocal rank fusion (the lesson "Hybrid Search"). A chunk that shows up in several lists rises to the top.

### HyDE in more detail
The model writes a short pretend answer. It may be wrong. We embed the pretend answer as a passage and use it to search. It works because an answer looks more like your documents, in style and in words, than a short question does. The pretend answer is used only for searching. It is never a source.

### Which one to choose
Multi-query helps when the question is vague or uses other words than your documents. HyDE helps when the question is very short. Both add model calls and waiting. If your questions are already clear, skip both.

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

docs = ["Defective items get a refund.", "Shipping takes a few days."]
question = "stuff broke, money back?"

reply = ask(f"Write 3 other ways to ask this, one per line, no numbers:\n{question}")
queries = [question] + [line for line in reply.split("\n") if line.strip()][:3]
vectors = embed(docs, "passage")

found = set()
for v in embed(queries, "query"):
    scores = [sum(a * b for a, b in zip(v, d)) for d in vectors]
    found.add(docs[scores.index(max(scores))])

print("SEARCHES:", len(queries))
print("FOUND:", sorted(found))
```

How to read it:

- The model writes other ways to ask.
- We search with the original and the new ones.
- A set merges the results, so none appears twice.

Teacher note: Show the program and "How to read it". Ask: "If the model returns 3 lines, how many searches run?" Then STOP. The answer: Four: the original plus three. If wrong, give this hint: "Look at how `queries` is built." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
SEARCHES: 4
FOUND: ['Defective items get a refund.']
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why search with more than one wording?" Then STOP. A good answer: Another wording can match a document that the first one misses. If it is wrong, give this hint: "Does the user use the same words as the document?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Measure Retrieval". Its goal is: "Give your RAG app a score for retrieval quality, so you can tell if a change helps." Promise nothing beyond that.
