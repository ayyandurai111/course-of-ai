# Lesson 10: Reranking

Goal: Fetch 20 candidates, then let a second model pick the best 4.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

An app searches 500 chunks with fast, rough scores.

> **Question:** Can I return a tent after using it?
> **Answer:** Tents come in three colours.

The right chunk exists, but it was ranked 5th and only 4 are sent.

Teacher note: Ask: "Why do you think the right chunk was ranked too low?" Then STOP. A good answer: Embeddings compare the question and chunk separately, which is fast but rough. If it is wrong, give this hint: "The vectors were made before anyone asked this question." and ask: "Did the chunk's numbers know about the question when they were made?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Go wide first, then narrow. Fetch 20 candidates with fast search, then let a **reranker** read the question and each candidate together and keep the best 4. It is sharper but slower, so it only sees the candidates.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Why not rerank every chunk?" A) It gives worse answers  B) It must run again for every pair, so it is too slow  C) It cannot read text  D) It only works on 4 chunks
Teacher note: The answer is B: It must run again for every pair, so it is too slow. Then STOP. If the pick is wrong, give this hint: "Think about how many runs one question would need." and ask: "For 500 chunks, how many question and chunk pairs are there?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A developer reads a pile of 500 CVs. First she scans each one for 10 seconds and makes a pile of 20. Then she reads those 20 carefully and picks 4. Nobody reads all 500 carefully.

Your search works the same way. Embeddings turn the question and each chunk into numbers separately. This is fast but rough. A reranker (a cross-encoder) reads the question and one chunk together, so it sees how they fit. This is sharper but slower.

**Go wide first (20 candidates), then narrow (4).**

### Fail safe
The reranker is a call to NVIDIA's servers, and it can fail. If it does, the code prints a short note and keeps the old order. A broken ranker must not break your answers.

### How a reranker is different
An embedding turns each chunk into numbers once, ahead of time, without seeing any question. That is why search is fast. A reranker takes the question and one chunk together and says how well they fit. It must run again for every pair, so it is slow. That is why we use it only on 20 candidates, not on every chunk.

### Choosing the numbers
20 candidates and then the best 4 is a starting point. If the right chunk is often ranked 25th by search, the reranker never sees it, so widen the first step. If the prompt feels noisy, keep fewer at the end.

### The cost
It is one extra call to a server for every question, and a little more waiting. If the call fails, the code keeps the old order.

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
chunks = ["tent colours", "used tent returns", "tent sizes", "shipping"]

def rough(chunk):
    return "tent" in chunk

def careful(chunk):
    return ("tent" in chunk) + ("returns" in chunk)

candidates = [c for c in chunks if rough(c)][:3]
best = sorted(candidates, key=careful, reverse=True)[:1]
print("candidates:", candidates)
print("best:", best)
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The rough pass keeps the three tent chunks. The careful pass puts the one about returns first. If the guess is wrong, give this hint: "The careful score counts two words." and ask: "Which candidate contains both 'tent' and 'returns'?" If wrong again, explain kindly and let them run it.

Expected output:

```text
candidates: ['tent colours', 'used tent returns', 'tent sizes']
best: ['used tent returns']
```

## Stage 4: Break

The reranker's server is down, and the whole app fails with it.

```python
def rerank(candidates):
    raise ConnectionError("reranker is down")

def search(candidates):
    try:
        ordered = rerank(candidates)
    except ConnectionError:
        print("app crashed")
        ordered = []
    return ordered

print(search(["used tent returns", "tent colours"]))
```

It prints:

```text
app crashed
[]
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "You already have a list in a usable order." and ask: "Which variable still holds the results from before reranking?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
        print("app crashed")
        ordered = []
```

With:

```python
        print("reranker failed, keeping the old order")
        ordered = candidates
```

Fixed output:

```text
reranker failed, keeping the old order
['used tent returns', 'tent colours']
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why keep the old order when the reranker fails?" Then STOP. A good answer: A rough order still gives an answer; a broken extra step must not break the app. If it is wrong, give this hint: "Which is worse for the customer?" and ask: "Is a rough answer better than no answer here?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Contextual Chunks". Its goal is: "Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own." Promise nothing beyond that.
