# Lesson 8: Grounded Answers

Goal: Make the app say "I don't know" when the documents do not hold the answer, instead of guessing.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A support bot's search always returns its closest chunks.

> **Question:** Do you sell kayaks?
> **Answer:** Yes! We have a lovely range of kayaks.

The shop sells no kayaks.

Teacher note: Ask: "Why do you think the bot invented an answer?" Then STOP. A good answer: Search returned unrelated chunks, and the model wanted to be helpful, so it guessed. If it is wrong, give this hint: "What did the model receive, and what was it allowed to say?" and ask: "Was the model ever told it may say it does not know?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Two defences. Prompt rules: use only the context, cite, and reply with one exact sentence when the answer is missing. A score threshold: if even the best chunk is below `MIN_SCORE`, skip the model call and answer "I don't know" at once.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Why is the score threshold useful even with good prompt rules?" A) It is plain code that always runs, and a model can break a rule  B) It makes the model smarter  C) It adds more chunks  D) It rewrites the question
Teacher note: The answer is A: It is plain code that always runs, and a model can break a rule. Then STOP. If the pick is wrong, give this hint: "One defence asks, the other decides." and ask: "Can a model ignore an if statement in your program?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
MIN_SCORE = 0.5

def answer(best_score):
    if best_score < MIN_SCORE:
        return "I don't know"
    return "answer from the chunks [1]"

print(answer(0.82))
print(answer(0.12))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The first score passes the threshold, the second is below it, so no model call is made. If the guess is wrong, give this hint: "Compare each score with MIN_SCORE." and ask: "Which of the two scores is smaller than the limit?" If wrong again, explain kindly and let them run it.

Expected output:

```text
answer from the chunks [1]
I don't know
```

## Stage 4: Break

The program counts refusals, but it counts zero.

```python
REFUSAL = "I don't know"

def answer(best_score):
    if best_score < 0.5:
        return "Sorry, no idea about that."
    return "answer from the chunks [1]"

replies = [answer(0.82), answer(0.12)]
print("refusals:", replies.count(REFUSAL))
```

It prints:

```text
refusals: 0
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The counter looks for one exact sentence." and ask: "Which words does the count compare with, and which words are returned?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
return "Sorry, no idea about that."
```

With:

```python
return REFUSAL
```

Fixed output:

```text
refusals: 1
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why must the refusal be one fixed sentence?" Then STOP. A good answer: So the program can check for it and tell a refusal from an answer. If it is wrong, give this hint: "Think about who has to recognise it." and ask: "How would code recognise a refusal worded differently each time?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Hybrid Search". Its goal is: "Search by meaning and by exact keywords at the same time, and merge the two result lists." Promise nothing beyond that.
