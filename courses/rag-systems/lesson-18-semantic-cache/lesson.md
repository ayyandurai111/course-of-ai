# Lesson 18: Semantic Cache

Goal: Reuse an answer when a new question means the same as an old one, and know when that is dangerous.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

The app reuses answers for questions that look alike.

> **Question:** Can I return shoes after 14 days?
> **Answer:** Yes, returns within 14 days are accepted.

That was the cached answer to: Can I return shoes within 14 days?

Teacher note: Ask, as an optional guess from everyday sense: "Why was the old answer reused?" A) The two questions look alike but mean different things  B) The cache is empty  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

A **semantic cache** embeds the new question, finds the closest old one, and reuses its answer only if the similarity is at least a **threshold**. A wrong cached answer is worse than a slow fresh one, so be strict: we start at 0.97.

For example, "within 14 days" and "after 14 days" share almost every word but ask opposite things.

Unlike the exact cache of lesson 17, this one cannot jump to a key. It compares the new vector with every saved one.

    saved = []                              # (vector, scope, answer)

    def lookup(vector, scope):
        best, best_score = None, THRESHOLD
        for old_vector, old_scope, answer in saved:
            score = sum(a * b for a, b in zip(vector, old_vector))
            if old_scope == scope and score >= best_score:
                best, best_score = answer, score
        return best

`scope` holds the settings that change an answer, for example `make_key(k, mode, MODEL)` from lesson 17. Only entries with the same scope can match. When `lookup` returns `None`, do the normal work, then `saved.append((vector, scope, answer))`.

Teacher note: Teach the text above first. Then ask: "What does a higher threshold do?" A) More reuse and more risk  B) Fewer reuses and safer answers  C) Nothing. Then STOP. The answer is B. If wrong, give this hint: "It is the bar a match must reach." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Two customers ask: "How many days do I have to return a tent?" and "What is the return period for a tent?" The words differ, so the exact cache misses. But the answer is the same.

A semantic cache embeds the new question, finds the closest old question, and reuses its answer if the similarity is at least a threshold.

### The danger
"Can I return shoes within 14 days?" and "Can I return shoes after 14 days?" look almost the same to an embedding. Their answers are opposite. **A wrong cached answer is worse than a slow fresh one.**

So the threshold must be strict. At the time of writing, articles suggest about 0.85 for caching search results, but about 0.97 to 0.99 for whole answers. We start at 0.97 and tune on your own questions.

It pays off when many people repeat questions (FAQ, support). For unique questions it gives little.

### How it works
The app embeds the new question and compares it with the embeddings of old questions. If the closest one scores at or above the threshold, the app reuses its answer. If not, it does the normal work and saves the new question and answer.

### Choosing the threshold
A lower threshold means more reuse, but more risk of a wrong answer. A higher threshold is safer, but fewer questions hit. The demo prints real scores, so you can pick a value from your own questions and not from an article.

### Who may share a cache
A cached answer must be shown only to people who may read the same documents. The lesson "Access Control and Leaky Caches" comes back to this.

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

THRESHOLD = 0.97
cached = "Can I return shoes within 14 days?"
new = ["Can I return shoes within 14 days?",
       "Can I return shoes after 14 days?",
       "Where is my parcel?"]

old_vector = embed([cached], "query")[0]
for question, vector in zip(new, embed(new, "query")):
    score = sum(a * b for a, b in zip(old_vector, vector))
    print("REUSE    " if score >= THRESHOLD else "ask again", f"{score:.2f}", question)
```

How to read it:

- The cached question and each new one become vectors.
- The score shows how alike two questions are.
- Only a score at or above the threshold reuses the answer. Real scores decide, so check them on your model.

Teacher note: Show the program and "How to read it". Ask: "Which question is certain to be reused?" Then STOP. The answer: The first: it is the same as the cached one. If wrong, give this hint: "Which one is identical?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
REUSE     1.00 Can I return shoes within 14 days?
ask again 0.86 Can I return shoes after 14 days?
ask again 0.19 Where is my parcel?
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why be strict with whole answers?" Then STOP. A good answer: Questions with opposite answers can score very close, and a wrong answer is worse than a slow one. If it is wrong, give this hint: "What does a false match cost?" and ask: "Which hurts more: waiting, or a wrong rule?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Fresh Caches and Prompt Caching". Its goal is: "Make sure caches never serve answers from old documents, and understand the provider's prompt caching." Promise nothing beyond that.
