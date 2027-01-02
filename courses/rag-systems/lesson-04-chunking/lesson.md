# Lesson 4: Chunking

Goal: Cut documents into small searchable chunks in two ways, and see how size changes the result.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team indexed a long policy as one block.

> **Question:** Can I return worn shoes?
> **Answer:** Our policy covers tents, gift cards, shipping, shoes and repairs.

The shoe rule is in there, buried.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the answer be so vague?" A) The whole policy was returned as one big piece  B) The model forgot the shoe rule  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

We cut documents into small pieces called **chunks**, ideally one idea each. One way is to cut at headings, so a section stays together with its title.

For example, "Shoes: return within 30 days, unworn." is one idea that makes sense alone.

The shoe example cuts at headings. Here is how to write the other way too, cutting by size, for text with no headings.

    def cut(text, size=500, overlap=100):
        step = size - overlap
        end = max(len(text) - overlap, 1)
        return [text[i:i + size] for i in range(0, end, step)]

`text[i:i + size]` takes up to `size` characters from position `i`. With the defaults, chunks start at 0, 400, 800 and so on, so neighbours share 100 characters. Keep `overlap` smaller than `size`, or the step is zero or less and the function fails or returns nothing.

For headings, this version cuts only where `## ` starts a line, so `###` subheadings stay inside their section:

    import re

    chunks = []
    for section in re.split(r"(?m)^## ", doc)[1:]:
        title, _, body = section.partition("\n")
        chunks.append(title + ": " + body.strip())

`[1:]` drops whatever came before the first heading, so handle that text yourself if it matters. Store each chunk with the `source` and `page` from lesson 3.

Teacher note: Teach the text above first. Then ask: "What is the best chunk?" A) The whole document  B) One word  C) One idea, big enough to make sense alone. Then STOP. The answer is C. If wrong, give this hint: "It must be small enough to match and still mean something." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A team indexes a long policy as one block. A question about shoes finds the block, but the block also holds tents, gift cards and shipping. The model gets too much noise. So we cut documents into small pieces called **chunks**. One chunk should hold one idea.

### Two ways to cut
**Fixed size with overlap.** Cut every 500 characters. Each piece repeats the last 100 characters of the one before. The overlap stops a sentence from being cut away from its meaning.

**By heading.** Cut at the headings of a Markdown file. A section stays together, and the heading is added to the chunk text.

We count characters, not tokens, to keep it simple. At the time of writing, about 4 characters is 1 token in English.

**One chunk, one idea: small enough to match, big enough to make sense.**

### How to choose a chunk size
If chunks are too small, one chunk has no meaning alone, like "It takes 2 to 4 days." If chunks are too big, one chunk holds many ideas, so it matches many questions a little and none of them well. A good start for plain text is a few hundred characters with a small overlap. The best number depends on your documents, so we test it later (the lesson "Measure Retrieval").

### Overlap and headings
Overlap repeats the end of one chunk at the start of the next. If an idea is cut at the border, it still appears whole in one of the two chunks. Cutting by heading keeps one topic together and adds the heading as context. Fixed size works on any text. Heading cuts work only when your files have headings.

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

doc = ("## Tents\nReturn within 60 days.\n"
       "## Shoes\nReturn within 30 days, unworn.")

chunks = []
for section in doc.split("## ")[1:]:
    title, body = section.split("\n", 1)
    chunks.append(title + ": " + body.strip())

question = "Can I return worn shoes?"
chosen = [c for c in chunks if c.split(":")[0].lower() in question.lower()]
print("CHUNKS:", len(chunks))
print("SENT:", chosen)
print("ANSWER:", ask(f"Using only this: {chosen}\n{question}"))
```

How to read it:

- The document is cut at each heading.
- The heading is added in front of its text.
- We pick the chunk by its heading. Later lessons search by meaning.
- Only the chosen chunk goes to the model.

Teacher note: Show the program and "How to read it". Ask: "Will the tent rule be sent to the model?" Then STOP. The answer: No: only the shoe chunk matches the question. If wrong, give this hint: "Which heading word appears in the question?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
CHUNKS: 2
SENT: ['Shoes: Return within 30 days, unworn.']
ANSWER: No. Shoes must be unworn to be returned, within 30 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why cut a document into chunks?" Then STOP. A good answer: A small chunk holds one idea, so the model gets the right part without noise. If it is wrong, give this hint: "What does a search return if the file is one block?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Embeddings". Its goal is: "Turn text into numbers that capture meaning, and measure how close two texts are." Promise nothing beyond that.
