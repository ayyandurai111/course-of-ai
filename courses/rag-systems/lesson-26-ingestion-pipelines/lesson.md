# Lesson 26: Ingestion Pipelines

Goal: Re-index only the files that changed.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we make the index update only the files that changed now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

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
First, rename a file: it counts as one removed and one new. Second, edit a file and edit it back: the hash returns to the old value, so check what `scripts/ingest.py` reports.

Next lesson: see what your app really does, and block bad changes.
