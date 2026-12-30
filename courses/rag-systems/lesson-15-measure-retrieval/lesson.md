# Lesson 15: Measure Retrieval

Goal: Give your RAG app a score for retrieval quality, so you can tell if a change helps.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A developer changes the chunk size, asks three questions and ships it.

> **Question:** How long does a repair take?
> **Answer:** I don't know.

Last week the app answered this. Nobody checked.

Teacher note: Ask: "Why do you think the problem was not noticed?" Then STOP. A good answer: Only a few questions were tried by feel; there was no fixed list and no score. If it is wrong, give this hint: "What did the developer compare the new version with?" and ask: "Were last week's questions asked again?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Keep a **test set**: real questions, each with the file that holds the answer. Run it after every change. **hit@k**: is the right file in the top k? **MRR**: how high is it? First place gives 1, second 0.5, third 0.33.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "hit is high and MRR is low. What does that mean?" A) The right file is never found  B) The right file is found but ranked low  C) The test set is empty  D) Every answer is correct
Teacher note: The answer is B: The right file is found but ranked low. Then STOP. If the pick is wrong, give this hint: "One score says found, the other says how high." and ask: "If it is found but the score for position is small, where is it?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A developer changes the chunk size from 500 to 800 characters. She asks three questions, the answers look good, and she says "it feels better". The next week a customer finds a question that now fails. She never checked the old questions again.

The fix is a test set. It is a list of real questions, and for each one, the file that holds the answer. You run it after every change and compare the score.

### Two simple scores
**hit@k** asks: is the right file in the top k results? If 7 of 8 questions find it, hit@4 is 88%.

**MRR** (mean reciprocal rank) asks: how high is the right file? First place gives 1, second gives 0.5, third gives 0.33. An MRR of 1.00 means the right file is always first.

**Measure retrieval first. If the right chunk is never found, no prompt can save the answer.**

### Building a good test set
Each item is a real question and the file that holds the answer. If you can, take questions from real users, in their own words, and do not copy them from the document. Include easy and hard questions. Twenty to fifty is a good start. Eight is only a demo.

### Reading the scores
hit@k tells you if the right file is found at all. MRR tells you how high it is. If hit is high and MRR is low, the right chunk is found but buried, so reranking may help. If hit is low, look at loading, chunking and search. After every change, run the test again and compare with the last number.

### Limits
A test set measures only what is in it. If a model drafts the questions, a person must read every one.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
# rank of the right file for each question (None = not in the top 4)
ranks = [1, 2, None, 1]

hit = sum(r is not None for r in ranks) / len(ranks)
mrr = sum(1 / r for r in ranks if r) / len(ranks)

print(f"hit@4 {hit:.2f}")
print(f"MRR   {mrr:.2f}")
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: 3 of 4 are found. The points are 1, 0.5 and 1, divided by all 4 questions. If the guess is wrong, give this hint: "A missed question still counts in the total." and ask: "How many questions were found, out of how many?" If wrong again, explain kindly and let them run it.

Expected output:

```text
hit@4 0.75
MRR   0.62
```

## Stage 4: Break

The score looks great, although half the questions fail.

```python
ranks = [1, None, 1, None]

found = [r for r in ranks if r]
mrr = sum(1 / r for r in found) / len(found)

print(f"MRR {mrr:.2f}")
```

It prints:

```text
MRR 1.00
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "A miss should pull the score down." and ask: "What number should you divide by so that misses count?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
mrr = sum(1 / r for r in found) / len(found)
```

With:

```python
mrr = sum(1 / r for r in found) / len(ranks)
```

Fixed output:

```text
MRR 0.50
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why count the misses?" Then STOP. A good answer: Leaving them out hides exactly the failures the test should show. If it is wrong, give this hint: "What is the score for?" and ask: "Would you learn anything from a score that ignores failures?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Measure Answers". Its goal is: "Score the final answers for faithfulness and correctness, using a judge model." Promise nothing beyond that.
