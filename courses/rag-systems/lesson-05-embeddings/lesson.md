# Lesson 5: Embeddings

Goal: Turn text into numbers that capture meaning, and measure how close two texts are.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

The shop's app searches by matching words.

> **Question:** Can I send back a tent I do not like?
> **Answer:** I found nothing about that.

The document says: Tents can be returned within 60 days.

Teacher note: Ask, as an optional guess from everyday sense: "Why might word matching find nothing?" A) The customer used different words from the document  B) The document is too short  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

An **embedding** is a list of numbers (a vector) that a model makes from a text. Similar meaning gives vectors that point the same way. **Cosine similarity** measures that: 1 is the same direction, near 0 is unrelated.

For example, "send back a tent" and "tents can be returned" use different words but mean nearly the same, so their vectors are close.

"Point the same way" can be checked by hand, with two tiny vectors: `a = [3, 4]` and `b = [4, 3]`.

1. Multiply the pairs and add them (the **dot product**): 3×4 + 4×3 = 24.
2. Find each length: √(3×3 + 4×4) = 5, and `b` is also 5.
3. Divide: 24 / (5 × 5) = 0.96. They point almost the same way.

Try `[3, 4]` with `[-4, 3]`: the dot product is -12 + 12 = 0, so the score is 0.

To get real vectors you call `client.embeddings.create`. `input` is a list of texts. `extra_body` adds a field that the `openai` library does not know, here NVIDIA's `input_type`. You get back `.data`, one item per text in the same order, and each `.embedding` is a list of numbers. For many texts, send 32 at a time:

    vectors = []
    for start in range(0, len(texts), 32):
        vectors += embed(texts[start:start + 32], "passage")

`len(vectors[0])` shows how many numbers one vector has.

Teacher note: Teach the text above first. Then ask: "Two texts score near 1. What does that tell you?" A) Their meaning is very close  B) They have the same length  C) They use the same words. Then STOP. The answer is A. If wrong, give this hint: "The score compares meaning, not spelling." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A customer asks "Can I send back a tent I do not like?" The document says "Tents can be returned within 60 days". They share almost no words. Word matching fails. We need to match meaning.

### Vectors and closeness
An **embedding** is a list of numbers (a vector) made by a model from a text. Texts with similar meaning get similar numbers. **Cosine similarity** compares two vectors: 1 means the same direction, near 0 means unrelated.

This model family wants to know the kind of text. Use `"passage"` for text you store and `"query"` for the question. The wrong one lowers quality. Texts go in batches of 32, and text longer than the model limit is cut at the end.

The model used in this course is `nvidia/nemotron-3.5-embed-1b`. Its page, with Python example code, is here: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python

Embedding the same text twice costs twice. A later lesson adds a cache.

**Close meaning means close numbers.**

### A small picture
Imagine a map where every text is a dot. Texts about returns sit in one area. Texts about shipping sit in another. A question is also a dot, and the nearest dots are the best matches.

A real embedding is a map with many more directions than two. It has hundreds or thousands of numbers, and the demo prints how many. The idea is the same: near means similar.

### What embeddings are not
They do not understand like a person. They catch the general meaning, so they can miss exact things such as codes, names and numbers (the lesson "Hybrid Search" fixes that). They can also put "within 14 days" and "after 14 days" close together, because the topic is the same (the lesson "Semantic Cache" shows why that matters). And scores from one model cannot be compared with scores from another model.

## Stage 3: Code

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])

EMBED = os.environ.get("NVIDIA_EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b")

def embed(texts, kind):
    data = client.embeddings.create(model=EMBED, input=texts,
                                    extra_body={"input_type": kind}).data
    return [d.embedding for d in data]

from math import sqrt

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (sqrt(sum(x * x for x in a)) * sqrt(sum(y * y for y in b)))

texts = ["Tents can be returned within 60 days.", "Orders arrive in 2 to 4 days."]
question = "Can I send back a tent I do not like?"

query_vector = embed([question], "query")[0]
for text, vector in zip(texts, embed(texts, "passage")):
    print(f"{cosine(query_vector, vector):.2f}  {text}")
```

How to read it:

- `embed` asks the model to turn each text into a vector.
- The question is sent as `query` and documents as `passage`. This model requires that.
- `cosine` compares two vectors. Higher means closer in meaning.

Teacher note: Show the program and "How to read it". Ask: "Which text should score higher?" Then STOP. The answer: The return rule, because its meaning is closer to the question. If wrong, give this hint: "Ignore the exact words. Which text is about sending something back?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
0.22  Tents can be returned within 60 days.
0.00  Orders arrive in 2 to 4 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why compare vectors instead of words?" Then STOP. A good answer: Vectors compare meaning, so different words can still match. If it is wrong, give this hint: "Think of two sentences that say the same thing differently." If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Vector Store". Its goal is: "Store chunks with their vectors in a file and search them by meaning." Promise nothing beyond that.
