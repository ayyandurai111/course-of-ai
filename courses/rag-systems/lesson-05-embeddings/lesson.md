# Lesson 5: Embeddings

Goal: Turn text into numbers that capture meaning, and measure how close two texts are.

## Step 1: Meaning as numbers
Teacher note: Ask: "The question says 'send back a tent' and the document says 'returned'. Different words, same meaning. How can a computer match them?" Wait, then explain.

A customer asks "Can I send back a tent I do not like?" The document says "Tents can be returned within 60 days". They share almost no words. Word matching fails. We need to match meaning.

### Vectors and closeness
An **embedding** is a list of numbers (a vector) made by a model from a text. Texts with similar meaning get similar numbers. **Cosine similarity** compares two vectors: 1 means the same direction, near 0 means unrelated.

This model family wants to know the kind of text. Use `"passage"` for text you store and `"query"` for the question. The wrong one lowers quality. Texts go in batches of 32, and text longer than the model limit is cut at the end.

The model used in this course is `nvidia/nemotron-3.5-embed-1b`. Its page, with Python example code, is here: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python

Embedding the same text twice costs twice. A later lesson adds a cache.

**Close meaning means close numbers.**

### A small picture
Imagine a map where every text is a dot. Texts about returns sit in one area. Texts about shipping sit in another. A question is also a dot, and the nearest dots are the best matches.

A real embedding is a map with many more directions than two. It has hundreds or thousands of numbers, and the demo prints how many. The idea is the same: near means similar.

### What embeddings are not
They do not understand like a person. They catch the general meaning, so they can miss exact things such as codes, names and numbers (Lesson 9 fixes that). They can also put "within 14 days" and "after 14 days" close together, because the topic is the same (Lesson 18 shows why that matters). And scores from one model cannot be compared with scores from another model.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we measure how close some sentences are now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Measure it
Teacher note: Call get_lesson_code(5). New: src/rag/retrieval/embed.py (embed_texts, cosine), scripts/similarity_demo.py, numpy in requirements. Copy, adapt the example sentences to the learner's documents. Ask the learner which sentence they think scores highest, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    pip install -r requirements.txt
    python scripts/similarity_demo.py

You see the vector length and the sentences from highest to lowest score. Is the top one what you guessed?

### Finding things gets its own folder
Embeddings start a new job: finding the right chunk. Your teacher creates `src/rag/retrieval/`. Embeddings, the store, keyword search and reranking will all live here. When you look for a bug in search, you know which folder to open.

New this lesson:
- `scripts/similarity_demo.py` (a command you run)
- `src/rag/retrieval/embed.py` (finds the right chunks)

### Break it
- Ask the question in another language.
- Use a question with one rare word.
- Swap `"passage"` and `"query"` and compare the scores.

Next: store thousands of these vectors and search them.
