# Lesson 11: Contextual Chunks

Goal: Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop's app indexed its refund page in small chunks.

> **Question:** How long does a refund take?
> **Answer:** I don't know.

One chunk says: It takes 2 to 4 days.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the app not find the answer?" A) The chunk never says what "it" is  B) The number 4 confuses it  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

A chunk should carry its own context. Before indexing, a model reads the document and writes one short sentence for each chunk, such as "This chunk is about how long refunds take." That note goes in front of the chunk.

For example, "This chunk is about how long refunds take." in front of "It takes 2 to 4 days." makes it findable.

Writing the notes "when the index is built" is one loop over the chunks of a document.

    indexed = []
    for chunk in chunks:
        note = ask(f"Document: {document[:6000]}\nChunk: {chunk}\n"
                   "Write one short sentence saying what the chunk is about.")
        indexed.append({"text": chunk,
                        "search_text": note.strip() + " " + chunk})

`document[:6000]` keeps the first 6000 characters. Embed `search_text` and use it for keyword search too. Keep `text` so you can show the original words. Save the result in your store, so you never pay for the same notes twice. Many calls in a row can be refused for a while (lesson "Rate Limits, Cost and Speed").

Teacher note: Teach the text above first. Then ask: "When should the notes be written?" A) Once, when the index is built  B) For every question  C) Only when the answer is wrong. Then STOP. The answer is A. If wrong, give this hint: "A note does not depend on the question." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

A chunk says: "It takes 2 to 4 days." Nobody can tell what "it" is. Is it a refund? A delivery? A repair? A search for "how long does a refund take" may never find this chunk, because the chunk does not say the word "refund".

The fix: a model reads the whole document (the first 6000 characters) and writes one short sentence for each chunk, such as "This chunk is about how long refunds take, from the refund policy." That note goes in front of the chunk text before we embed it and before keyword search.

**A chunk should carry its own context, because search cannot see the rest of the document.**

This costs one model call per chunk. So do it once, when you build the index, not at question time.

### What the note looks like
Before: "It takes 2 to 4 days."
After: "This chunk is about how long refunds take, from the refund policy. It takes 2 to 4 days."
Now both search by meaning and keyword search can see the word "refund".

### The cost, and when it helps
It is one model call per chunk, so 500 chunks means 500 calls. Do it once, when you build the index. It helps most when chunks say "it", "this" or "the above". Chunks that already name their subject gain little.

### Check the notes
A model can write a wrong note, and a wrong note sends searches to the wrong place. Read a sample by eye.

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

document = "Refunds. We send money back to your card. It takes 2 to 4 days."
chunk = "It takes 2 to 4 days."

note = ask(f"Document: {document}\nChunk: {chunk}\n"
           "Write one short sentence saying what the chunk is about.")
indexed = note + " " + chunk          # done once, while building the index

print("BEFORE:", "refund" in chunk.lower())
print("INDEXED:", indexed)
```

How to read it:

- The model reads the whole document and one chunk.
- Its one sentence goes in front of the chunk.
- This runs once at indexing time, not for every question.

Teacher note: Show the program and "How to read it". Ask: "What will the BEFORE line show?" Then STOP. The answer: False: the chunk alone never says refund. If wrong, give this hint: "Read the chunk. Is the word there?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
BEFORE: False
INDEXED: This chunk is about how long refunds take. It takes 2 to 4 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why write notes at index time?" Then STOP. A good answer: Each chunk then costs one model call once, not one for every question. If it is wrong, give this hint: "Compare the number of chunks with the number of questions." and ask: "What happens to the cost as more people ask?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Parent-Child Chunks". Its goal is: "Search with small chunks, but answer with the whole section they came from." Promise nothing beyond that.
