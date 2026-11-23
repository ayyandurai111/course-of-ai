# Lesson 19: Fresh Caches and Prompt Caching

Goal: Make sure caches never serve answers from old documents, and understand the provider's prompt caching.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Rate Limits, Cost and Speed". Its goal, in the lesson's own words, is: "Survive "slow down" errors, and find out where the time goes." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The cache that remembers old facts
Teacher note: Tell the story. Ask the learner how the app could know a document changed. Wait. Then explain the version and the provider prompt caching, one part at a time.

A team changes its return rule from 30 days to 60. The documents are updated. But the cache still holds yesterday's answer, "30 days", and keeps serving it. Nothing is broken. The cache simply does not know.

### Put a version in every key
`store.corpus_version()` makes a short fingerprint from all chunk ids. If any chunk is added, removed or edited, the version changes. We put it in every cache key and in the semantic cache scope. **Old entries are never deleted by hand. They just stop matching.**

### Provider prompt caching is something else
Some providers store the processed start of your prompt (the prefix) and charge less when the next prompt starts the same way. That cache belongs to the provider. You cannot read it. You can only help it by keeping the start of your prompt identical. It needs an identical start, and some providers need a minimum length and drop entries after a few minutes. Not every model supports it. So put stable parts first (system rules) and changing parts last (context, question). Never put a timestamp or a user ID at the start.

### Watch out
Without a version, nothing is broken and nothing warns you. The app just gives old answers. That is why the version goes into every key from the start.

### Before the version
Teacher note: Ask this one question and wait: "Why does a version in every cache key mean we never delete old entries by hand?" A good answer: When a chunk changes, the version changes, so old entries simply stop matching. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build the version and try prompt caching
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(19) once). New: `scripts/usage_demo.py`, `store.corpus_version`, `llm.last_usage`, and the version in `src/rag/pipeline.py` keys. Ask the learner what they expect to see on the second call, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Run the demo that sends a long, identical system prompt twice:

    python scripts/usage_demo.py

It prints the usage numbers. Look for `cached_tokens`. If it is missing or zero, this model or endpoint does not report it. That is a fine result.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/usage_demo.py` (a command you run)

### Break it
Teacher note: One at a time. Before each test ask what the learner expects to see. Wait for the answer each time.

First, ask a question, edit one document, delete `var/rag.db`, run `python scripts/build_index.py`, and ask again (old chunks of an edited file stay in the index until the lesson "Ingestion Pipelines" fixes that). You should get a fresh answer, not a cached one. Second, ask your teacher to add the current time at the start of the system prompt in `scripts/usage_demo.py`. Why would that defeat a prefix cache?

Next lesson: free tiers say "slow down". What then?

Teacher note: Before you call ship_and_next, ask this one question and wait: "How often do your documents change, and what would a stale answer cost you?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
