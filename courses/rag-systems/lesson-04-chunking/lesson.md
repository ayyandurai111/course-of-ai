# Lesson 4: Chunking

Goal: Cut documents into small searchable chunks in two ways, and see how size changes the result.

## Step 1: One idea per piece
Teacher note: Ask the learner: "If a document has 20 topics, what happens if we search the whole document as one block?" Wait. Then explain chunks and the two ways of cutting.

A team indexes a long policy as one block. A question about shoes finds the block, but the block also holds tents, gift cards and shipping. The model gets too much noise. So we cut documents into small pieces called **chunks**. One chunk should hold one idea.

### Two ways to cut
**Fixed size with overlap.** Cut every 500 characters. Each piece repeats the last 100 characters of the one before. The overlap stops a sentence from being cut away from its meaning.

**By heading.** Cut at the headings of a Markdown file. A section stays together, and the heading is added to the chunk text.

We count characters, not tokens, to keep it simple. At the time of writing, about 4 characters is 1 token in English.

**One chunk, one idea: small enough to match, big enough to make sense.**

### How to choose a chunk size
If chunks are too small, one chunk has no meaning alone, like "It takes 2 to 4 days." If chunks are too big, one chunk holds many ideas, so it matches many questions a little and none of them well. A good start for plain text is a few hundred characters with a small overlap. The best number depends on your documents, so we test it later (Lesson 15).

### Overlap and headings
Overlap repeats the end of one chunk at the start of the next. If an idea is cut at the border, it still appears whole in one of the two chunks. Cutting by heading keeps one topic together and adds the heading as context. Fixed size works on any text. Heading cuts work only when your files have headings.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we cut your documents into chunks and look at the pieces now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Cut and look
Teacher note: Call get_lesson_code(4). New: src/rag/ingestion/chunking.py (split_fixed, split_by_heading, make_chunks) and scripts/show_chunks.py. Copy into my-rag. Ask which way the learner thinks will give cleaner pieces, wait, then give the commands. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/show_chunks.py fixed
    python scripts/show_chunks.py

The first cuts by size. The second cuts by heading. Compare: where does a fixed chunk start or end in the middle of a sentence?

### Your first test
Chunking belongs next to the loader, because both get text ready for search. This lesson also adds your first test, `tests/test_chunking.py`. Chunking is plain Python with no network, so a test runs in a second and costs nothing. Your teacher installs pytest (`pip install pytest`) and runs `pytest`. Later, when you change how text is cut, this test tells you at once if something broke.

New this lesson:
- `scripts/show_chunks.py` (a command you run)
- `src/rag/ingestion/chunking.py` (reads and cuts documents)

### Break it
Your teacher changes the settings one at a time, you run `python scripts/show_chunks.py fixed`.
- Size 50: pieces are too small to mean anything.
- Size 5000: pieces are too big and hold many topics.
- Overlap 0: sentences are cut in half.

Next: how can a computer find the chunk that means the same as a question? With embeddings.
