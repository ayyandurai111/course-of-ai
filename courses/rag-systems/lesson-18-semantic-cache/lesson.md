# Lesson 18: Semantic Cache

Goal: Reuse an answer when a new question means the same as an old one, and know when that is dangerous.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

The app reuses answers for questions that look alike.

> **Question:** Can I return shoes after 14 days?
> **Answer:** Yes, returns within 14 days are accepted.

That was the cached answer to: Can I return shoes within 14 days?

Teacher note: Ask: "Why do you think the app reused an opposite answer?" Then STOP. A good answer: The two questions have almost the same embedding, and the threshold was loose. If it is wrong, give this hint: "Compare the two questions word by word." and ask: "How many words differ between them?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

A **semantic cache** embeds the new question, finds the closest old one, and reuses its answer only if the similarity is at least a **threshold**. A wrong cached answer is worse than a slow fresh one, so be strict: we start at 0.97.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What does a higher threshold do?" A) More reuse and more risk  B) Fewer reuses and safer answers  C) Nothing  D) It deletes the cache
Teacher note: The answer is B: Fewer reuses and safer answers. Then STOP. If the pick is wrong, give this hint: "It is the bar a match must reach." and ask: "If the bar goes up, do more or fewer questions pass it?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
THRESHOLD = 0.97
# toy similarity scores to a cached question
scores = {"return period for a tent": 0.99,
          "shoes after 14 days (cached: within)": 0.93,
          "where is my parcel": 0.21}

for question, score in scores.items():
    print("REUSE    " if score >= THRESHOLD else "ask again", question)
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Only the true paraphrase reaches 0.97. If the guess is wrong, give this hint: "Compare each score with the threshold." and ask: "Which scores are at least 0.97?" If wrong again, explain kindly and let them run it.

Expected output:

```text
REUSE     return period for a tent
ask again shoes after 14 days (cached: within)
ask again where is my parcel
```

## Stage 4: Break

Someone lowered the threshold to save money.

```python
THRESHOLD = 0.85
scores = {"same meaning": 0.98, "opposite meaning": 0.96}

for name, score in scores.items():
    print(name, "->", "REUSE" if score >= THRESHOLD else "ask again")
```

It prints:

```text
same meaning -> REUSE
opposite meaning -> REUSE
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Choose a bar that lets the first pass and stops the second." and ask: "Which number lies between the two scores?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
THRESHOLD = 0.85
```

With:

```python
THRESHOLD = 0.97
```

Fixed output:

```text
same meaning -> REUSE
opposite meaning -> ask again
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why be strict with whole answers?" Then STOP. A good answer: Questions with opposite answers can score very close, and a wrong answer is worse than a slow one. If it is wrong, give this hint: "What does a false match cost?" and ask: "Which hurts more: waiting, or a wrong rule?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Fresh Caches and Prompt Caching". Its goal is: "Make sure caches never serve answers from old documents, and understand the provider's prompt caching." Promise nothing beyond that.
