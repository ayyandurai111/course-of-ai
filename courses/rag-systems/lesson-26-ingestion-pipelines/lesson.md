# Lesson 26: Ingestion Pipelines

Goal: Re-index only the files that changed.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Observability and Capstone". Its goal, in the lesson's own words, is: "See every question your app answers, and block changes that make it worse." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

## Step 1: Only re-index what changed
Teacher note: Tell the story and ask: "A folder has 200 files and one changed. What is the cheapest correct update?" Wait. Then explain the parts below one at a time.

Say a team re-builds the whole index every night. It re-embeds every file, even though only one changed. It wastes time, money and rate limit.

The idea: keep a fingerprint (a hash) of every file in `var/manifest.json`. On each run, compare:

- New or changed file: delete its old chunks first, then add the new ones. If you skip the delete, the old text stays searchable.
- Removed file: purge its chunks and its cached answers.
- `--full` rebuilds everything.

The corpus version changes by itself, so old cached answers stop matching (lesson 19).

**Delete the old chunks before you add the new ones.**

### Why a hash
A hash is a short code made from the content of a file. If one letter changes, the hash changes. If nothing changed, the hash is the same. Comparing hashes is fast and needs no model call.

### Mistakes to avoid
Do not forget to delete the old chunks of a changed file, or the old text stays searchable. Do not forget to clear the cached answers of a removed file, or the answer lives on after the document is gone.

### Before the update
Teacher note: Ask this one question and wait: "A file changed. Why must you delete its old chunks before you add the new ones?" A good answer: Otherwise the old text stays searchable. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Build it and run it
Teacher note: Call `get_lesson_code(26)`. New: `scripts/ingest.py`, `var/manifest.json` (made on first run), `docs.load_file`, `store.sources()`. Run the steps below one at a time and wait for the learner's report after each. The teacher makes the file edits. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Run the first update:

    python scripts/ingest.py

The first run processes every file. Now ask the teacher to change one line in one document, then:

    python scripts/ingest.py

Only that file should appear in `changed or new`. Then delete a file and run it again. It should appear under `removed`, and questions about it should now fail.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/ingest.py` (a command you run)

### Break it
Teacher note: One test at a time. Before each test ask what `scripts/ingest.py` will report. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
First, rename a file: it counts as one removed and one new. Second, edit a file and edit it back: the hash returns to the old value, so check what `scripts/ingest.py` reports.

Next lesson: see what your app really does, and block bad changes.

Teacher note: Before you call save_progress, ask this one question and wait: "How often do your files change, and how often should the index update?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
