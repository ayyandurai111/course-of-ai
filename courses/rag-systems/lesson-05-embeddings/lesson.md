# Lesson 5: Embeddings

Goal: Turn text into numbers that capture meaning, and measure how close two texts are.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

The shop's app searches by matching words.

> **Question:** Can I send back a tent I do not like?
> **Answer:** I found nothing about that.

The document says: Tents can be returned within 60 days.

Teacher note: Ask: "Why do you think it found nothing?" Then STOP. A good answer: The question and the document use different words for the same meaning. If it is wrong, give this hint: "Compare the words in the question and in the document." and ask: "Does the document contain the words 'send back'?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

An **embedding** is a list of numbers (a vector) that a model makes from a text. Similar meaning gives vectors that point the same way. **Cosine similarity** measures that: 1 is the same direction, near 0 is unrelated.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Two texts score near 1. What does that tell you?" A) Their meaning is very close  B) They have the same length  C) They use the same words  D) One is a copy of the other file
Teacher note: The answer is A: Their meaning is very close. Then STOP. If the pick is wrong, give this hint: "The score compares meaning, not spelling." and ask: "Can two texts with different words still point the same way?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
from math import sqrt

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (sqrt(sum(x * x for x in a)) * sqrt(sum(y * y for y in b)))

# toy vectors: [returns, shipping]
question = [0.9, 0.1]
texts = {"returned within 60 days": [0.8, 0.2], "arrives in 2 days": [0.1, 0.9]}

for text, vector in texts.items():
    print(f"{cosine(question, vector):.2f}  {text}")
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The question points mostly to 'returns', like the first text, so that score is near 1 and the other is low. If the guess is wrong, give this hint: "Compare which number is big in each vector." and ask: "Which text's vector leans the same way as the question?" If wrong again, explain kindly and let them run it.

Expected output:

```text
0.99  returned within 60 days
0.22  arrives in 2 days
```

## Stage 4: Break

A shortcut skips part of the maths, and the wrong text wins.

```python
from math import sqrt

def score(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot

question = [0.9, 0.1]
print("returns :", round(score(question, [0.8, 0.2]), 2))
print("shipping:", round(score(question, [1.0, 9.0]), 2))
```

It prints:

```text
returns : 0.74
shipping: 1.8
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "A long vector gets a big total even when it points elsewhere." and ask: "What could you divide by so that only the direction counts?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    return dot
```

With:

```python
    length = sqrt(sum(x * x for x in a)) * sqrt(sum(y * y for y in b))
    return dot / length
```

Fixed output:

```text
returns : 0.99
shipping: 0.22
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why divide by the lengths?" Then STOP. A good answer: So the score compares direction (meaning), not how big the numbers are. If it is wrong, give this hint: "Think of two arrows of different length." and ask: "Should a longer arrow count as more similar?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Vector Store". Its goal is: "Store chunks with their vectors in a file and search them by meaning." Promise nothing beyond that.
