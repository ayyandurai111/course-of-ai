# Lesson 9: Hybrid Search

Goal: Search by meaning and by exact keywords at the same time, and merge the two result lists.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop's search works by meaning.

> **Question:** SKU 4471-B
> **Answer:** Here is some general information about orders and products.

The one chunk with that exact code is not at the top.

Teacher note: Ask: "Why do you think search by meaning missed the code?" Then STOP. A good answer: A code has no meaning to compare, so only exact word matching would find it. If it is wrong, give this hint: "Think about what the numbers of an embedding capture." and ask: "What does '4471-B' mean?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Keep two searches: by meaning (good with paraphrases) and by keywords (BM25, good with codes and names). Merge them by **rank**: each list gives a chunk 1/(60 + rank) points and the points are added. This is reciprocal rank fusion.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "A chunk is 2nd in both lists, another is 1st in one and 5th in the other. Which wins?" A) The one that is 1st in one list  B) The one that is 2nd in both  C) Always a tie  D) Neither is kept
Teacher note: The answer is B: The one that is 2nd in both. Then STOP. If the pick is wrong, give this hint: "Add the two point values for each." and ask: "Which is bigger: 1/62 + 1/62, or 1/61 + 1/65?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
meaning = ["A", "B", "C"]
keyword = ["B", "C", "A"]

points = {}
for ranking in (meaning, keyword):
    for rank, chunk in enumerate(ranking, 1):
        points[chunk] = points.get(chunk, 0) + 1 / (60 + rank)

for chunk in sorted(points, key=points.get, reverse=True):
    print(chunk, round(points[chunk], 4))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: B is 2nd and 1st, the best pair of places. A is 1st and 3rd. C is 3rd and 2nd. If the guess is wrong, give this hint: "A higher place gives more points, and the two lists are added." and ask: "Which chunk has the two best places together?" If wrong again, explain kindly and let them run it.

Expected output:

```text
B 0.0325
A 0.0323
C 0.032
```

## Stage 4: Break

Someone added the raw scores instead. A chunk with a big keyword score but a poor meaning match beats the right one.

```python
meaning = {"right": 0.82, "other": 0.60, "noisy": 0.10}
keyword = {"right": 8.0, "other": 1.0, "noisy": 9.0}

total = {c: meaning[c] + keyword[c] for c in meaning}

print("winner:", max(total, key=total.get))
```

It prints:

```text
winner: noisy
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "The two scales differ. Use only the positions." and ask: "What could you compute for each chunk from its place in a list?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
total = {c: meaning[c] + keyword[c] for c in meaning}
```

With:

```python
def rank(scores, c): return sorted(scores, key=scores.get, reverse=True).index(c) + 1
total = {c: 1 / (60 + rank(meaning, c)) + 1 / (60 + rank(keyword, c)) for c in meaning}
```

Fixed output:

```text
winner: right
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why merge by rank and not by score?" Then STOP. A good answer: The two scores are on different scales, so adding them lets one side dominate. If it is wrong, give this hint: "Compare the size of the two kinds of numbers." and ask: "What happens to 0.10 next to 9.0?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Reranking". Its goal is: "Fetch 20 candidates, then let a second model pick the best 4." Promise nothing beyond that.
