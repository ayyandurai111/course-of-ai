# Lesson 25: Access Control and Leaky Caches

Goal: Make sure each person only gets answers from documents they may read.

## Step 1: Permissions at retrieval
Teacher note: Tell the story and ask: "Where should the check happen: before the model sees the text, or after it answers?" Wait. Then explain the parts below one at a time.

Say a team adds a staff handbook to the index. It says staff get 30% off. A customer asks, "Is there a staff discount?" and the app answers. Nobody planned that.

The rule: **check permission at retrieval time, before the model sees anything.** Filtering the answer afterwards is too late, because the secret is already in the prompt.

Here a file at the top of `data/` is "public". A file inside a folder belongs to that folder's group, so `staff/internal-hr.md` is for `staff`. Your teacher adapts this to your own folders. The default is public only.

### How the check works
Each chunk is saved with the groups that may read it. At question time, only the chunks of the asker's groups are searched. The model never sees the rest, so it cannot leak them.

### Caches can undo your permissions
Three leaks to know:

- A cached answer made for staff is served to the public. The fix is to put the groups in every cache key.
- A deleted document is still in the index or in cached answers. The fix is `store.purge_source`, which deletes its chunks and clears the caches.
- Permissions go stale when a folder moves. Re-index after any move.

When you are unsure, fail closed: give less, not more.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add group permissions to your app now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build the group filter
Teacher note: Call `get_lesson_code(25)`. New: `data/staff/internal-hr.md`, `allowed_groups` in `src/rag/ingestion/docs.py`, a `groups` filter in `store.load_all`, and `ask.py --groups`.

Run these three commands:

    python scripts/build_index.py
    python scripts/ask.py "staff discount"
    python scripts/ask.py --groups staff,public "staff discount"

Ask the learner what each command should say. The first should say it does not know. The second should answer with a source.

## Step 3: Break it: the leaking cache
Teacher note: One test at a time. The teacher edits the code, the learner only runs. Put the fix back afterwards and confirm with the learner.

Ask your teacher to remove `groups` from the cache key. Run the staff question with `--groups staff,public`, then the public one. Watch the leak. Then ask the teacher to put it back.

Next lesson: keep the index in step with a changing folder.
