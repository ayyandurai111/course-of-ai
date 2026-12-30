# Lesson 16: Measure Answers

Goal: Score the final answers for faithfulness and correctness, using a judge model.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's retrieval score is perfect.

> **Question:** How long can I return a tent?
> **Answer:** 60 days, and we pay the return shipping.

The chunk says 60 days. It says nothing about shipping costs.

Teacher note: Ask: "Why did a perfect retrieval score not catch this?" Then STOP. A good answer: Retrieval only checks that the right chunk was found, not what the model wrote. If it is wrong, give this hint: "What exactly does a retrieval score look at?" and ask: "Does hit@k ever read the answer?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Score the answers too. **Faithful**: is every claim supported by the retrieved text? **Correct**: does it agree with a reference answer a person wrote? A second model call, the **judge**, grades both and replies in JSON. The judge can be wrong, so read a sample of its reasons.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "An answer is correct but adds an unsupported claim. Which check fails?" A) Faithful  B) hit@k  C) MRR  D) None
Teacher note: The answer is A: Faithful. Then STOP. If the pick is wrong, give this hint: "One check compares with the retrieved text." and ask: "Which check asks whether the text supports every claim?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team sees a perfect retrieval score. But users still complain. The right chunk was found, and the model still added a sentence that was not in the document. Retrieval scores cannot see that.

### Two questions about every answer
**Faithful:** is every claim in the answer supported by the retrieved text? This is the check for made-up facts (hallucination). "I don't know" counts as faithful.

**Correct:** does the answer agree with a reference answer that a person wrote?

We ask a second model call, the judge, to grade both. It reads the question, the reference, the chunks and the answer, and replies with JSON.

### The judge is not perfect
A judge can be too kind, can like long answers, and can repeat a mistake of the first model. **Read a sample of its reasons by hand. Judge the judge.**

### How the judge works
For each test question, the app gets an answer. Then it makes a second call. The judge reads the question, the reference answer, the chunks and the answer, and replies in JSON with faithful, correct and a short reason. One test question has no answer in your documents, to check that "I don't know" works.

### Reading the results
If faithful is low, the model adds things that are not in the chunks, so tighten the prompt. If correct is low but faithful is high, the right chunk was probably not found, or the reference answer is out of date. The two scores point to different fixes.

### Limits
A judge can be too kind, or like long answers. Read a sample of its reasons by hand. It also makes one or two extra calls per question, so a free tier may say 429 and ask you to wait.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
chunk = "tents can be returned within 60 days"
claims = ["returned within 60 days", "we pay the return shipping"]

supported = [c for c in claims if c in chunk]
print("supported:", len(supported), "of", len(claims))
print("faithful:", len(supported) == len(claims))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Only the first claim is in the chunk, so the answer is not faithful. This toy judge compares text; a real judge is a model. If the guess is wrong, give this hint: "Is each claim written inside the chunk?" and ask: "Does the chunk mention shipping?" If wrong again, explain kindly and let them run it.

Expected output:

```text
supported: 1 of 2
faithful: False
```

## Stage 4: Break

The judge adds friendly words around its JSON, and the program breaks.

```python
import json

reply = 'Sure! Here is my grade: {"faithful": false} Hope this helps.'

try:
    text = reply
    print(json.loads(text))
except json.JSONDecodeError:
    print("could not read the grade")
```

It prints:

```text
could not read the grade
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Keep only the part from the first brace to the last." and ask: "Where does the JSON begin and end inside the reply?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    text = reply
```

With:

```python
    text = reply[reply.index("{"):reply.rindex("}") + 1]
```

Fixed output:

```text
{'faithful': False}
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why score answers as well as retrieval?" Then STOP. A good answer: The model can add or change things even when the right chunk was found. If it is wrong, give this hint: "Which step comes after finding?" and ask: "Can a good page still be misread?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Caching Layers". Its goal is: "Stop paying twice for the same work by caching embeddings and exact answers." Promise nothing beyond that.
