# Lesson 12: Parent-Child Chunks

Goal: Search with small chunks, but answer with the whole section they came from.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

An app uses very small chunks.

> **Question:** Can I return a used tent?
> **Answer:** Used tents: see conditions.

The conditions are in the next sentence, which was not sent.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the conditions be missing?" A) The matching piece was too small to hold them  B) The shop has no conditions  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Search small, answer big. Cut each section into small **child** chunks and search those. Each child keeps a link to its **parent**, the whole section, and the prompt shows the parent.

For example, the search matches "Used tents: see conditions." but the model receives the whole tents section.

Here is how to make the children and remember their parents. `sections` is the list of sections you get by cutting at headings, as in lesson 4.

    parents, children = {}, []
    for number, section in enumerate(sections):
        parent_id = f"returns.md#{number}"
        parents[parent_id] = section
        for start in range(0, len(section), 120):
            children.append((section[start:start + 120], parent_id))

Embed only the children, and store `parent_id` with each one. After the search, swap children for parents:

    ids = [parent_id for text, parent_id in best_children]
    context = [parents[i] for i in dict.fromkeys(ids)]

`best_children` is the top results, best first. `dict.fromkeys` removes repeated ids and keeps their order, so a shared parent is sent once. A cut every 120 characters can split a word, so add overlap (lesson 4) if that hurts the matches.

Teacher note: Teach the text above first. Then ask: "What is searched, and what is sent to the model?" A) Parents are searched, children are sent  B) Children are searched, their parents are sent  C) Both are searched and sent. Then STOP. The answer is B. If wrong, give this hint: "Small pieces match precisely." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A developer has a problem with chunk size. Small chunks match a question very precisely. But a small chunk is too short for the model to answer well. Big chunks give the model enough to read, but they match less precisely because they hold many ideas.

So use both. Cut each section into small child chunks, and search those. Each child also stores its parent: the whole section. When a child matches, the prompt shows the parent. If two children share a parent, it is shown once.

**Small chunks find. Big chunks answer.**

### How parent and child work together
When you build the index, each section is cut into small children (here 120 characters). Each child is saved with a link to its parent, the whole section. At question time, search runs over the children only. For each match, the app swaps the child for its parent. If two children share a parent, the parent is sent once.

### Choosing the sizes
Children should be small enough to hold one idea. Parents should be big enough to hold the full answer, but not so big that they fill the prompt. A very long section makes a very long parent, which costs more and adds noise.

### When to use it
It works well for long documents where each section tells one story, such as policies and manuals. For short notes it adds little.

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

EMBED = os.environ.get("NVIDIA_EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b")

def embed(texts, kind):
    data = client.embeddings.create(model=EMBED, input=texts,
                                    extra_body={"input_type": kind}).data
    return [d.embedding for d in data]

parents = {"tents": "Used tents: see conditions. Clean and dry, within 60 days."}
children = [("Used tents: see conditions.", "tents"),
            ("Clean and dry, within 60 days.", "tents")]
question = "Can I return a used tent?"

q = embed([question], "query")[0]
vectors = embed([text for text, _ in children], "passage")
scores = [sum(a * b for a, b in zip(q, v)) for v in vectors]
child, parent = children[scores.index(max(scores))]

print("MATCHED:", child)
print("SENT:", parents[parent])
print("ANSWER:", ask(f"Using only this: {parents[parent]}\n{question}"))
```

How to read it:

- Small child chunks are searched.
- Each child remembers its parent.
- The model receives the parent.

Teacher note: Show the program and "How to read it". Ask: "Will the model see "Clean and dry"?" Then STOP. The answer: Yes: the parent section holds it, whichever child matched. If wrong, give this hint: "Look at what is put in the prompt." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
MATCHED: Used tents: see conditions.
SENT: Used tents: see conditions. Clean and dry, within 60 days.
ANSWER: Yes, if it is clean and dry and within 60 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why search small chunks but send the whole section?" Then STOP. A good answer: Small chunks match well, and the section gives the model the full facts. If it is wrong, give this hint: "Which is easier to match, and which holds more facts?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Follow-up Questions". Its goal is: "Make a chat work, so a short follow-up like "And for shoes?" is understood." Promise nothing beyond that.
