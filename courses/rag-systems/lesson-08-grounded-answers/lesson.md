# Lesson 8: Grounded Answers

Goal: Make the app say "I don't know" when the documents do not hold the answer, instead of guessing.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A support bot's search always returns its closest chunks.

> **Question:** Do you sell kayaks?
> **Answer:** Yes! We have a lovely range of kayaks.

The shop sells no kayaks.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the bot say yes to kayaks?" A) It was given unrelated text and still tried to answer  B) The shop sells kayaks secretly  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Two defences. Prompt rules: use only the context, cite, and reply with one exact sentence when the answer is missing. A score threshold: if even the best chunk is below `MIN_SCORE`, skip the model call and answer "I don't know" at once.

For example, if the best chunk scores 0.1 and the minimum is 0.3, your code answers "I don't know" without calling the model.

The prompt rules go in a `system` message, so the person's question stays separate from your instructions.

    RULES = ("Use only the context. Cite sources like [1]. If the answer is "
             "missing, reply exactly: I don't know. "
             "Say so if two sources disagree.")

    reply = client.chat.completions.create(model=MODEL, messages=[
        {"role": "system", "content": RULES},
        {"role": "user", "content": f"{context}\nQuestion: {question}"}])
    text = reply.choices[0].message.content
    refused = "i don't know" in text.lower().replace("’", "'")

`context` is the numbered chunks from lesson 7. `refused` is `True` when the model gave the fixed sentence. Do not test with `==`, because a model may add a full stop or a curly apostrophe.

Teacher note: Teach the text above first. Then ask: "Why is the score threshold useful even with good prompt rules?" A) It is plain code that always runs, and a model can break a rule  B) It makes the model smarter  C) It adds more chunks. Then STOP. The answer is A. If wrong, give this hint: "One defence asks, the other decides." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team launches a support bot. A customer asks about a product the shop does not sell. The search still returns four chunks, because search always returns something. The model sees them, wants to be helpful, and invents a friendly answer. It sounds right. It is wrong.

Two defences stop this. Use both.

### Defence 1: the prompt
The system prompt (the fixed instructions sent with every question) gets four rules: use only the context, cite your sources like [1], reply with one exact sentence when the answer is missing, and mention it when two sources disagree. An exact sentence is easy for your program to check.

### Defence 2: a score threshold
Every chunk has a similarity score. If even the best chunk is below `MIN_SCORE`, nothing in the documents is close to the question. Then the app skips the model call. It answers "I don't know" at once, and it saves time and money.

**A good RAG app is allowed to say "I don't know". A wrong answer is worse than no answer.**

### The exact sentence
The refusal is one fixed sentence. Your program can check a fixed sentence easily, and users learn to recognise it. If the model words "I don't know" in its own way each time, your program cannot tell a refusal from an answer.

### Choosing the score threshold
If it is too high, the app refuses good questions. If it is too low, nonsense gets through to the model. The right value depends on your model and your documents. You find it by testing real questions, and the lesson "Measure Retrieval" shows how to measure it.

### Why two defences
The model can break a prompt rule. The threshold is plain code, and it always works. Together they are stronger than either one alone.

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

MIN_SCORE = 0.3   # tune this on your own documents
docs = ["Tents can be returned within 60 days.", "Orders arrive in 2 to 4 days."]
vectors = embed(docs, "passage")

def answer(question):
    q = embed([question], "query")[0]
    scores = [sum(a * b for a, b in zip(q, v)) for v in vectors]
    best = max(scores)
    print(f"best score {best:.2f}")
    if best < MIN_SCORE:
        return "I don't know"
    return ask("Use only this text. If the answer is missing, reply exactly: I don't know\n"
               f"{docs[scores.index(best)]}\n{question}")

print(answer("Can tents be returned?"))
print(answer("Do you sell kayaks?"))
```

How to read it:

- Every question gets a best score.
- Below `MIN_SCORE` the model is not called.
- Above it, the prompt tells the model to use only the text.

Teacher note: Show the program and "How to read it". Ask: "If the best score is below MIN_SCORE, is the chat model called?" Then STOP. The answer: No: the function returns before `ask`. If wrong, give this hint: "Find the line with `return "I don't know"`." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
best score 0.76
Yes, tents can be returned within 60 days.
best score 0.00
I don't know
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why check the score before calling the model?" Then STOP. A good answer: Plain code can say I don't know at once, without the model guessing. If it is wrong, give this hint: "What if nothing in the documents is close?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Hybrid Search". Its goal is: "Search by meaning and by exact keywords at the same time, and merge the two result lists." Promise nothing beyond that.
