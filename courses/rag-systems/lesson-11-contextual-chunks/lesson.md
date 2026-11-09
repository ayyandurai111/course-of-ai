# Lesson 11: Contextual Chunks

Goal: Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Parent-Child Chunks". Its goal, in the lesson's own words, is: "Search with small chunks, but answer with the whole section they came from." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

## Step 1: Who is "it"?
Teacher note: Tell the story and ask: "What would a search need to know to find this chunk?" Wait.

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

### Before the notes
Teacher note: Ask this one question and wait: "Why is the note written once, when the index is built, and not at question time?" A good answer: It costs one model call per chunk. Doing it for every question would be slow and costly. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Index with notes
Teacher note: Call get_lesson_code(11). New: src/rag/ingestion/contextual.py and `chunking.embed_text`. Changed: scripts/build_index.py (`--contextual`) and src/rag/pipeline.py (BM25 uses `embed_text`). Update `my-rag`. Warn that it takes a while for many chunks. Give the command and wait. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Delete `var/rag.db` first so you start clean. Then run:

    python scripts/build_index.py --contextual

It makes one model call per chunk, so a big folder can take minutes and may meet the rate limit (429 means slow down).

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `src/rag/ingestion/contextual.py` (reads and cuts documents)

### Break it
Teacher note: One test at a time. Let the learner read the notes first. Before reading the notes ask whether all of them will be right. Before the old failing question ask whether it will work now. Wait for the answer each time.

First, ask your teacher to print a few of the notes, and read them. Are they correct? Second, ask the question that used to fail. Third, delete `var/rag.db`, run `python scripts/build_index.py` without the flag, and compare the answers.

Next: sometimes the problem is the opposite. A small chunk matches well but is too short to answer. Lesson 12 fixes that.

Teacher note: Before you call save_progress, ask this one question and wait: "Which chunk in your documents says "it" or "this" and needs a note?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
