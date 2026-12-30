# Lesson 4: Chunking

Goal: Cut documents into small searchable chunks in two ways, and see how size changes the result.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team indexed a long policy as one block.

> **Question:** Can I return worn shoes?
> **Answer:** Our policy covers tents, gift cards, shipping, shoes and repairs.

The shoe rule is in there, buried.

Teacher note: Ask: "Why do you think the answer is so vague?" Then STOP. A good answer: The whole policy is one block, so the model gets all topics and too much noise. If it is wrong, give this hint: "Think about how big the piece was that the search returned." and ask: "If a document has many topics and is one block, what does a match return?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

We cut documents into small pieces called **chunks**, ideally one idea each. One way is to cut at headings, so a section stays together with its title.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What is the best chunk?" A) The whole document  B) One word  C) One idea, big enough to make sense alone  D) Exactly one line, whatever it says
Teacher note: The answer is C: One idea, big enough to make sense alone. Then STOP. If the pick is wrong, give this hint: "It must be small enough to match and still mean something." and ask: "Does 'It takes 2 to 4 days.' make sense alone?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
doc = ("## Tents\nReturn within 60 days.\n"
       "## Shoes\nReturn within 30 days, unworn.")

chunks = []
for section in doc.split("## ")[1:]:
    title, body = section.split("\n", 1)
    chunks.append(title + ": " + body.strip())

for chunk in chunks:
    print(chunk)
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Each heading starts a new chunk, and the heading is added to its text. If the guess is wrong, give this hint: "The split happens at every heading." and ask: "How many headings are there, and what goes in front of each body?" If wrong again, explain kindly and let them run it.

Expected output:

```text
Tents: Return within 60 days.
Shoes: Return within 30 days, unworn.
```

## Stage 4: Break

This file has no headings, so it is cut by size. Look at where the cuts fall.

```python
text = "Unworn shoes can be returned within 30 days."
size, overlap = 24, 0

step = size
for start in range(0, len(text) - overlap, step):
    print(repr(text[start:start + size]))
```

It prints:

```text
'Unworn shoes can be retu'
'rned within 30 days.'
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Let each piece repeat the end of the one before." and ask: "How far should the next piece start, if it must repeat some characters?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
size, overlap = 24, 0

step = size
```

With:

```python
size, overlap = 24, 12

step = size - overlap
```

Fixed output:

```text
'Unworn shoes can be retu'
' can be returned within '
'rned within 30 days.'
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why does overlap help?" Then STOP. A good answer: An idea cut at a border still appears whole, or nearly whole, in a neighbouring chunk. If it is wrong, give this hint: "Think about the words at the border." and ask: "Where do the cut words appear a second time?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Embeddings". Its goal is: "Turn text into numbers that capture meaning, and measure how close two texts are." Promise nothing beyond that.
