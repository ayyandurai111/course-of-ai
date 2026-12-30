# Lesson 23: Images in RAG

Goal: Make pictures searchable. A vision model writes words about the picture, and an embedding model that reads pictures turns the picture itself into numbers.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team keeps its delivery times as a chart picture.

> **Question:** How long is delivery to Mexico?
> **Answer:** I don't know.

The answer is written in the chart.

Teacher note: Ask: "Why do you think the app cannot find it?" Then STOP. A good answer: The index holds only text, so the picture was never searchable. If it is wrong, give this hint: "What kind of thing does the index store?" and ask: "Are the words inside a picture text to the program?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

A vision model describes the picture in words. We index that text and keep the picture's file name as the source. This course's embedding model can also read a picture, so the description and the picture are embedded together.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Why keep a written description even when the model can embed pictures?" A) The answer model reads text, and keyword search needs words  B) Pictures cannot be stored  C) It makes the file smaller  D) It removes the need for a source
Teacher note: The answer is A: The answer model reads text, and keyword search needs words. Then STOP. If the pick is wrong, give this hint: "Think of who reads the chunk later." and ask: "Can keyword search match a word that was never written?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Say a team keeps a chart of delivery times as a picture. A customer asks, "How long is delivery to Mexico?" The answer is in the picture, but the index holds only text, so the picture can never be found.

The fix is simple. A vision model (a model that can look at pictures) describes the image in words. We index that text, and keep the picture's file name as the source.

**To search a picture, turn it into text first.**

The words are not the only thing we keep. The embedding model for this course, `nvidia/nemotron-3.5-embed-1b`, can read a picture directly (model page and example code: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python). It puts text and pictures in the same space, so a text question can land close to a picture. For each picture we embed the description and the picture together. The description is still needed: the answer model reads text, and keyword search needs words.

The prompt in `src/rag/ingestion/images.py` asks the model to include every visible word, number and chart title. Those are what people search for.

The reranker can read pictures too. When a chunk came from a PNG or JPEG, `src/rag/retrieval/rerank.py` sends the picture together with its text, so the reranker judges the real picture, not only the words about it.

### How a picture gets into the index
1. The loader finds the picture in your folder.
2. The vision model writes a description of it.
3. The description becomes a chunk, and the picture's file name is its source.
4. The embedding model embeds the description and the picture together.
5. Search finds the chunk like any other, and the answer cites the picture's file name.

### Limits
The picture embedding reads PNG and JPEG only. A `.webp` file is still described and searched by its description alone.

Descriptions can miss details or invent them. Check important ones by eye. A scanned PDF has pages with no text; those pages are pictures too. The same idea works if you first turn each page into an image (only mentioned here).

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
def describe(name):
    return "Chart: delivery to Mexico takes 5 days."

index = []
for name in ["delivery.png"]:
    index.append({"text": describe(name), "source": name})

for row in index:
    if "Mexico" in row["text"]:
        print(row["source"], "|", row["text"])
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: The description is indexed with the picture's name, so a text search finds it and cites the picture. The describe function is a toy stand-in for a vision model. If the guess is wrong, give this hint: "What does the print show first?" and ask: "Which file name is stored as the source?" If wrong again, explain kindly and let them run it.

Expected output:

```text
delivery.png | Chart: delivery to Mexico takes 5 days.
```

## Stage 4: Break

The picture embedding reads PNG and JPEG only, and a .webp file crashes the build.

```python
def embed_picture(name):
    if not name.endswith((".png", ".jpg", ".jpeg")):
        raise ValueError("cannot read " + name)
    return "text+picture"

for name in ["chart.png", "map.webp"]:
    try:
        kind = embed_picture(name)
        print(name, kind)
    except ValueError as error:
        print(error)
```

It prints:

```text
chart.png text+picture
cannot read map.webp
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "An unsupported picture still has its description." and ask: "What can still be indexed for a .webp file?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
        kind = embed_picture(name)
```

With:

```python
        kind = embed_picture(name) if name.endswith((".png", ".jpg", ".jpeg")) else "description only"
```

Fixed output:

```text
chart.png text+picture
map.webp description only
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why can a .webp still be found?" Then STOP. A good answer: Its written description is indexed even though the picture itself is not embedded. If it is wrong, give this hint: "What two things were indexed for the PNG?" and ask: "Which of them does not depend on the picture format?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Defending Against Poisoned Documents". Its goal is: "Stop a document from giving orders to your model." Promise nothing beyond that.
