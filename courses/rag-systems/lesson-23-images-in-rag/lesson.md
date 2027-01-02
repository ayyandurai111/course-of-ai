# Lesson 23: Images in RAG

Goal: Make pictures searchable. A vision model writes words about the picture, and an embedding model that reads pictures turns the picture itself into numbers.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team keeps its delivery times as a chart picture.

> **Question:** How long is delivery to Mexico?
> **Answer:** I don't know.

The answer is written in the chart.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the app not know?" A) The answer is inside a picture, not in any text  B) Mexico is too far  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

A vision model describes the picture in words. We index that text and keep the picture's file name as the source. This course's embedding model can also read a picture, so the description and the picture are embedded together.

For example, a description such as "Delivery to Mexico: 5 days" can be searched by words and read by the model.

The loader finds real files in your folder, so here is how to turn one into text that you can send. It is called a **data URL**.

    import base64

    def data_url(path):                       # path is a Path to a PNG or JPEG
        kind = "png" if path.suffix.lower() == ".png" else "jpeg"
        data = base64.b64encode(path.read_bytes()).decode()
        return f"data:image/{kind};base64,{data}"

Use it wherever the demo uses `url`. To send a picture to the reranker of lesson 10, give that passage both fields: `{"text": description, "image": data_url(path)}`. Each question and passage pair has a size limit, so a very large picture can be rejected.

Teacher note: Teach the text above first. Then ask: "Why keep a written description even when the model can embed pictures?" A) The answer model reads text, and keyword search needs words  B) Pictures cannot be stored  C) It makes the file smaller. Then STOP. The answer is A. If wrong, give this hint: "Think of who reads the chunk later." If wrong again, give the answer kindly and go on.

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

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set. This one also needs `pip install pillow`.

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

import base64
import io
from PIL import Image, ImageDraw          # pip install pillow

picture = Image.new("RGB", (240, 80), "white")
ImageDraw.Draw(picture).text((20, 30), "Delivery to Mexico: 5 days", fill="black")
buffer = io.BytesIO()
picture.save(buffer, "PNG")
url = "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode()

reply = client.chat.completions.create(model=MODEL, messages=[{"role": "user", "content": [
    {"type": "text", "text": "Describe this picture in one sentence, with any words in it."},
    {"type": "image_url", "image_url": {"url": url}}]}])
description = reply.choices[0].message.content

vector = embed([f'{description} <img src="{url}" />'], "passage")[0]
print("DESCRIPTION:", description)
print("SOURCE: delivery.png")
print("has vector:", len(vector) > 0)
```

How to read it:

- The program draws a small picture, so you need no file.
- The model describes it in words.
- The description and the picture are embedded together as a `passage`.
- The file name is kept as the source.

The program above builds the picture and its data URL in a few steps. Here is each one.

1. `Image.new("RGB", (240, 80), "white")` makes a blank picture in memory, and `ImageDraw.Draw(picture).text(...)` writes on it.
2. `io.BytesIO()` is a file that lives in memory. `picture.save(buffer, "PNG")` writes the PNG bytes into it, and `getvalue()` reads them back.
3. **base64** writes bytes as ordinary letters and digits, so they can travel inside JSON. `.decode()` makes the result a normal string.
4. The prefix `data:image/png;base64,` says what the string holds.
5. The message `content` is a list with two parts: the instruction (`text`) and the picture (`image_url`).
6. The `<img src="...">` tag is one of the forms NVIDIA accepts for a picture in the embedding input. An input with a picture must use `passage`.

Teacher note: Show the program and "How to read it". Ask: "Which part lets keyword search find the picture?" Then STOP. The answer: The written description. If wrong, give this hint: "What can a word search read?" If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
DESCRIPTION: A label reading: Delivery to Mexico: 5 days.
SOURCE: delivery.png
has vector: True
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why write a description of a picture?" Then STOP. A good answer: The words let search and the answer model use what is in the picture. If it is wrong, give this hint: "What can a keyword search read?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Defending Against Poisoned Documents". Its goal is: "Stop a document from giving orders to your model." Promise nothing beyond that.
