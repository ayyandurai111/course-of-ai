# Lesson 4: Chunking

Goal: Cut documents into small searchable chunks in two ways, and see how size changes the result.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Embeddings". Its goal, in the lesson's own words, is: "Turn text into numbers that capture meaning, and measure how close two texts are." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before the cutting
Teacher note: Ask this one question and wait: "If chunks are too small, what goes wrong? And if they are too big?" A good answer: Too small: a chunk has no meaning alone, like "It takes 2 to 4 days." Too big: it holds many ideas and matches none of them well. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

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
Teacher note: One test at a time. Before each setting (size 50, size 5000, overlap 0) ask what the pieces will look like. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
Your teacher changes the settings one at a time, you run `python scripts/show_chunks.py fixed`.
- Size 50: pieces are too small to mean anything.
- Size 5000: pieces are too big and hold many topics.
- Overlap 0: sentences are cut in half.

Next: how can a computer find the chunk that means the same as a question? With embeddings.

Teacher note: Before you call save_progress, ask this one question and wait: "Which of your documents has one idea per section, and which one runs on? How would you cut each?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
