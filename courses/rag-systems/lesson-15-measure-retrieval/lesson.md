# Lesson 15: Measure Retrieval

Goal: Give your RAG app a score for retrieval quality, so you can tell if a change helps.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A developer changes the chunk size, asks three questions and ships it.

> **Question:** How long does a repair take?
> **Answer:** I don't know.

Last week the app answered this. Nobody checked.

Teacher note: Ask, as an optional guess from everyday sense: "Why did nobody notice the break?" A) No fixed set of questions was run after the change  B) Chunk size never matters  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Keep a **test set**: real questions, each with the file that holds the answer. Run it after every change. **hit@k**: is the right file in the top k? **MRR**: how high is it? First place gives 1, second 0.5, third 0.33.

For example, if the right file is first for one question and second for another, MRR is (1 + 0.5) / 2 = 0.75.

A test set can be a small file, `tests.json`, that you edit by hand: `[{"question": "How long does a repair take?", "file": "repairs.md"}]`.

    import json

    with open("tests.json", encoding="utf-8") as f:
        tests = json.load(f)

    def rank_of(found_files, right, k=4):
        top = found_files[:k]
        return top.index(right) + 1 if right in top else 0

`found_files` is the file name of each search result, best first (from `meta["source"]` in your store). The result is 1 for first place and 0 for not found. Without the `in` check, `.index` raises `ValueError` on a miss. With one rank per test in `ranks`:

    hit = sum(r > 0 for r in ranks) / len(ranks)
    mrr = sum(1 / r for r in ranks if r) / len(ranks)

Teacher note: Teach the text above first. Then ask: "hit is high and MRR is low. What does that mean?" A) The right file is never found  B) The right file is found but ranked low  C) The test set is empty. Then STOP. The answer is B. If wrong, give this hint: "One score says found, the other says how high." If wrong again, give the answer kindly and go on.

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

files = {"returns.md": "Tents can be returned within 60 days.",
         "shipping.md": "Orders arrive in 2 to 4 days.",
         "repairs.md": "A repair takes one week."}
tests = [("Can tents be returned?", "returns.md"),
         ("How long does a repair take?", "repairs.md")]
names = list(files)
vectors = embed(list(files.values()), "passage")

ranks = []
for question, right in tests:
    q = embed([question], "query")[0]
    order = sorted(range(len(names)), key=lambda i: -sum(a * b for a, b in zip(q, vectors[i])))
    ranks.append([names[i] for i in order].index(right) + 1)

print("ranks", ranks)
print(f"hit@2 {sum(r <= 2 for r in ranks) / len(ranks):.2f}")
print(f"MRR   {sum(1 / r for r in ranks) / len(ranks):.2f}")
```

How to read it:

- Each test is a question plus the file that should be found.
- `ranks` records where that file landed.
- hit@2 and MRR summarise the ranks.

Teacher note: Show the program and "How to read it". Ask: "If both right files come first, what is MRR?" Then STOP. The answer: 1.00, because first place scores 1. If wrong, give this hint: "What does first place give?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
ranks [1, 1]
hit@2 1.00
MRR   1.00
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why keep a fixed set of test questions?" Then STOP. A good answer: Running the same questions after each change shows whether search got better or worse. If it is wrong, give this hint: "How do you know a change helped?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Measure Answers". Its goal is: "Score the final answers for faithfulness and correctness, using a judge model." Promise nothing beyond that.
