# Lesson 4: Chunking

Goal: Cut documents into small searchable chunks in two ways, and see how size changes the result.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Embeddings". Its goal, in the lesson's own words, is: "Turn text into numbers that capture meaning, and measure how close two texts are." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: One idea per piece
Teacher note: Ask the learner: "If a document has 20 topics, what happens if we search the whole document as one block?" Wait. Then explain chunks and the two ways of cutting.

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

### Before the cutting
Teacher note: Ask this one question and wait: "If chunks are too small, what goes wrong? And if they are too big?" A good answer: Too small: a chunk has no meaning alone, like "It takes 2 to 4 days." Too big: it holds many ideas and matches none of them well. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Cut and look
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(4) once). New: src/rag/ingestion/chunking.py (split_fixed, split_by_heading, make_chunks) and scripts/show_chunks.py. Copy into my-rag. Ask which way the learner thinks will give cleaner pieces, wait, then give the commands. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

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

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which of your documents has one idea per section, and which one runs on? How would you cut each?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
