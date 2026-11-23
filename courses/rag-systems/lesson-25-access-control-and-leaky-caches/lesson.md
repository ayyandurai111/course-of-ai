# Lesson 25: Access Control and Leaky Caches

Goal: Make sure each person only gets answers from documents they may read.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Ingestion Pipelines". Its goal, in the lesson's own words, is: "Re-index only the files that changed." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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
Teacher note: Ask this one question and wait: "A staff answer was cached. What stops it from reaching a public user?" A good answer: The groups are part of every cache key. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build the group filter
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(25) once). New: `data/staff/internal-hr.md`, `allowed_groups` in `src/rag/ingestion/docs.py`, a `groups` filter in `store.load_all`, and `ask.py --groups`.

Run these three commands:

    python scripts/build_index.py
    python scripts/ask.py "staff discount"
    python scripts/ask.py --groups staff,public "staff discount"

Ask the learner what each command should say. The first should say it does not know. The second should answer with a source.

## Step 3: Break it: the leaking cache
Teacher note: One test at a time. The teacher edits the code, the learner only runs. Put the fix back afterwards and confirm with the learner. Before the run ask: "Will the public user see the staff answer?" Wait for the answer each time.

Ask your teacher to remove `groups` from the cache key. Run the staff question with `--groups staff,public`, then the public one. Watch the leak. Then ask the teacher to put it back.

Next lesson: keep the index in step with a changing folder.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which of your documents should only some people read, and which group owns it?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
