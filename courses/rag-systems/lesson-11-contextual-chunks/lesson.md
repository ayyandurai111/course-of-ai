# Lesson 11: Contextual Chunks

Goal: Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A shop's app indexed its refund page in small chunks.

> **Question:** How long does a refund take?
> **Answer:** I don't know.

One chunk says: It takes 2 to 4 days.

Teacher note: Ask: "Why do you think the chunk was not found?" Then STOP. A good answer: The chunk says 'it' and never says 'refund', so search cannot connect them. If it is wrong, give this hint: "Read the chunk as if you had never seen the page." and ask: "What is 'it' in that sentence?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

A chunk should carry its own context. Before indexing, a model reads the document and writes one short sentence for each chunk, such as "This chunk is about how long refunds take." That note goes in front of the chunk.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "When should the notes be written?" A) Once, when the index is built  B) For every question  C) Only when the answer is wrong  D) After the answer is printed
Teacher note: The answer is A: Once, when the index is built. Then STOP. If the pick is wrong, give this hint: "A note does not depend on the question." and ask: "Does the note for a chunk change from one question to the next?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
chunk = "It takes 2 to 4 days."
note = "This chunk is about how long refunds take."

def found(text, word):
    return word in text.lower()

print(found(chunk, "refund"))
print(found(note + " " + chunk, "refund"))
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The bare chunk never says 'refund'. With the note in front, it does. If the guess is wrong, give this hint: "Search looks for the letters inside the text." and ask: "Which of the two texts contains 'refund'?" If wrong again, explain kindly and let them run it.

Expected output:

```text
False
True
```

## Stage 4: Break

This version writes the note while the customer waits. Count the model calls.

```python
calls = 0

def note(chunk):
    global calls
    calls += 1
    return "About refunds. " + chunk

chunks = ["It takes 2 to 4 days.", "It is free."]

def search(question):
    return [note(c) for c in chunks]

for q in ["refund time?", "refund cost?", "refunds?"]:
    search(q)
print("model calls:", calls)
```

It prints:

```text
model calls: 6
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Do the slow work before the questions arrive." and ask: "Where can you call note so it runs only once per chunk?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
def search(question):
    return [note(c) for c in chunks]
```

With:

```python
index = [note(c) for c in chunks]
def search(question):
    return index
```

Fixed output:

```text
model calls: 2
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why write notes at index time?" Then STOP. A good answer: Each chunk then costs one model call once, not one for every question. If it is wrong, give this hint: "Compare the number of chunks with the number of questions." and ask: "What happens to the cost as more people ask?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Parent-Child Chunks". Its goal is: "Search with small chunks, but answer with the whole section they came from." Promise nothing beyond that.
