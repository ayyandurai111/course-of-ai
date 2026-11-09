# Lesson 25: Access Control and Leaky Caches

Goal: Make sure each person only gets answers from documents they may read.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Ingestion Pipelines". Its goal, in the lesson's own words, is: "Re-index only the files that changed." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before the groups
Teacher note: Ask this one question and wait: "A staff answer was cached. What stops it from reaching a public user?" A good answer: The groups are part of every cache key. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Build the group filter
Teacher note: Call `get_lesson_code(25)`. New: `data/staff/internal-hr.md`, `allowed_groups` in `src/rag/ingestion/docs.py`, a `groups` filter in `store.load_all`, and `ask.py --groups`.

Run these three commands:

    python scripts/build_index.py
    python scripts/ask.py "staff discount"
    python scripts/ask.py --groups staff,public "staff discount"

Ask the learner what each command should say. The first should say it does not know. The second should answer with a source.

## Step 3: Break it: the leaking cache
Teacher note: One test at a time. The teacher edits the code, the learner only runs. Put the fix back afterwards and confirm with the learner. Before the run ask: "Will the public user see the staff answer?" Wait for the answer each time.

Ask your teacher to remove `groups` from the cache key. Run the staff question with `--groups staff,public`, then the public one. Watch the leak. Then ask the teacher to put it back.

Next lesson: keep the index in step with a changing folder.

Teacher note: Before you call save_progress, ask this one question and wait: "Which of your documents should only some people read, and which group owns it?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
