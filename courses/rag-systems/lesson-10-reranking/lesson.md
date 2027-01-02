# Lesson 10: Reranking

Goal: Fetch 20 candidates, then let a second model pick the best 4.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

An app searches 500 chunks with fast, rough scores.

> **Question:** Can I return a tent after using it?
> **Answer:** Tents come in three colours.

The right chunk exists, but it was ranked 5th and only 4 are sent.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the right chunk be missing from the answer?" A) It was found but ranked too low to be sent  B) It was deleted  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Go wide first, then narrow. Fetch 20 candidates with fast search, then let a **reranker** read the question and each candidate together and keep the best 4. It is sharper but slower, so it only sees the candidates.

For example, fetch 3 candidates by a rough rule, then ask a reranker which one really answers the question. A reranker is a model made for this job: it scores each candidate against the question.

The reranker lives on a server, so your code talks to it with an **HTTP POST**: you send data to a web address and wait for a reply.

1. **Headers** carry your key: `Authorization: Bearer <key>`.
2. **Body**: `json={...}` turns a dictionary into JSON text. Here it holds `query` and `passages`.
3. `timeout=60` stops the program waiting for ever.
4. `reply.raise_for_status()` raises an error for a failed status such as 401 or 500.
5. `reply.json()` turns the answer back into a dictionary, like `{"rankings": [{"index": 1, "logit": 0.85}]}`.

To keep the old order when the call fails, catch the error:

    def rerank(question, texts, keep=4):
        body = {"query": {"text": question},
                "passages": [{"text": t} for t in texts]}
        key = os.environ["NVIDIA_API_KEY"]
        try:
            reply = requests.post(URL, json=body, timeout=60,
                                  headers={"Authorization": "Bearer " + key})
            reply.raise_for_status()
            return [texts[r["index"]] for r in reply.json()["rankings"][:keep]]
        except requests.RequestException as error:
            print("reranker failed, keeping search order:", error)
            return texts[:keep]

`URL` is the address in the Code stage. One request takes up to 512 passages. A very long passage is rejected unless you add `"truncate": "END"` to the body, which cuts its end.

Teacher note: Teach the text above first. Then ask: "Why not rerank every chunk?" A) It gives worse answers  B) It must run again for every pair, so it is too slow  C) It cannot read text. Then STOP. The answer is B. If wrong, give this hint: "Think about how many runs one question would need." If wrong again, give the answer kindly and go on.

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

Use the same `NVIDIA_API_KEY` as lesson 1, and run `pip install requests`. The reranker is a separate model, `nvidia/nemotron-3.5-rerank-1b`, with its own web address, so we call it with `requests`.

```python
import os
import requests

URL = "https://ai.api.nvidia.com/v1/retrieval/nvidia/nemotron-3.5-rerank-1b/reranking"

chunks = ["Tents come in three colours.",
          "You can return a tent after using it if it is clean.",
          "Tent sizes: two or four people.",
          "Shipping takes two days."]
question = "Can I return a tent after using it?"

candidates = [c for c in chunks if "tent" in c.lower()][:3]     # wide and rough

reply = requests.post(
    URL,
    headers={"Authorization": "Bearer " + os.environ["NVIDIA_API_KEY"]},
    json={"query": {"text": question},
          "passages": [{"text": c} for c in candidates]},
    timeout=60)
reply.raise_for_status()

ranking = reply.json()["rankings"]                               # best first
print("CANDIDATES:", len(candidates))
for item in ranking:
    print(round(item["logit"], 2), candidates[item["index"]])
print("BEST:", candidates[ranking[0]["index"]])
```

How to read it:

- A cheap rule picks the candidates.
- The reranker gets the question and all the candidates in one request.
- It returns each candidate's position (`index`) and a score (`logit`), best first. Higher means more relevant. It is not a percentage and can be negative.

Teacher note: Show the program and "How to read it". Ask: "Will the reranking model see the shipping chunk?" Then STOP. The answer: No: it was not one of the candidates. If wrong, give this hint: "Look at the rule that builds `candidates`." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
CANDIDATES: 3
0.85 You can return a tent after using it if it is clean.
0.29 Tent sizes: two or four people.
0.16 Tents come in three colours.
BEST: You can return a tent after using it if it is clean.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why rerank only a few candidates?" Then STOP. A good answer: It reads the question with each candidate, so it is too slow for every chunk. If it is wrong, give this hint: "How often must the reranker compare?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Contextual Chunks". Its goal is: "Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own." Promise nothing beyond that.
