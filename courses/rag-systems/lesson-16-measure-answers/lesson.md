# Lesson 16: Measure Answers

Goal: Score the final answers for faithfulness and correctness, using a judge model.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team's retrieval score is perfect.

> **Question:** How long can I return a tent?
> **Answer:** 60 days, and we pay the return shipping.

The chunk says 60 days. It says nothing about shipping costs.

Teacher note: Ask, as an optional guess from everyday sense: "What could be wrong with this answer?" A) It adds a claim the chunk never made  B) The number 60 is wrong  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Score the answers too. **Faithful**: is every claim supported by the retrieved text? **Correct**: does it agree with a reference answer a person wrote? A second model call, the **judge**, grades both and replies in JSON. The judge can be wrong, so read a sample of its reasons.

For example, "we pay the return shipping" is unsupported if the chunk says nothing about shipping, so the answer is not faithful.

The judge replies with text, so your code must turn it into values, then average them over the test set.

    import json, re

    def grade(reply):
        match = re.search(r"\{.*\}", reply, re.S)
        try:
            return json.loads(match.group()) if match else {}
        except json.JSONDecodeError:
            return {}

    grades = [grade(r) for r in judge_replies]
    faithful = sum(g.get("faithful") is True for g in grades) / len(grades)

The pattern takes everything from the first `{` to the last `}`, and `re.S` lets it cross lines. `json.loads` turns JSON `true` into Python `True`. `judge_replies` is the list of judge texts, one per test question. A broken reply becomes `{}` and counts as a fail, so print those and read them. Add an `"answer"` field to each test in `tests.json` for the reference.

Teacher note: Teach the text above first. Then ask: "An answer is correct but adds an unsupported claim. Which check fails?" A) Faithful  B) hit@k  C) MRR. Then STOP. The answer is A. If wrong, give this hint: "One check compares with the retrieved text." If wrong again, give the answer kindly and go on.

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

import json
import re

chunk = "Tents can be returned within 60 days."
answer = "60 days, and we pay the return shipping."
reference = "60 days."

reply = ask(f"Context: {chunk}\nAnswer: {answer}\nReference: {reference}\n"
            "Is every claim in the answer supported by the context (faithful)? "
            "Does it agree with the reference (correct)? "
            'Reply only with JSON: {"faithful": true or false, "correct": true or false, "reason": "..."}')

match = re.search(r"\{.*\}", reply, re.S)
grade = json.loads(match.group()) if match else {}
print("FAITHFUL:", grade.get("faithful"))
print("CORRECT:", grade.get("correct"))
print("REASON:", grade.get("reason"))
```

How to read it:

- A second model call acts as the judge.
- It is asked to reply in JSON.
- `re.search` takes the JSON part even if words surround it.

Teacher note: Show the program and "How to read it". Ask: "Should this answer be marked faithful?" Then STOP. The answer: No: the shipping claim is not in the context. If wrong, give this hint: "Check each claim against the chunk." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
FAITHFUL: False
CORRECT: True
REASON: The shipping claim is not in the context.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why score answers as well as retrieval?" Then STOP. A good answer: The model can add or change things even when the right chunk was found. If it is wrong, give this hint: "Which step comes after finding?" and ask: "Can a good page still be misread?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Caching Layers". Its goal is: "Stop paying twice for the same work by caching embeddings and exact answers." Promise nothing beyond that.
