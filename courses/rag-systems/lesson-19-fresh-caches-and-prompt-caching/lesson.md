# Lesson 19: Fresh Caches and Prompt Caching

Goal: Make sure caches never serve answers from old documents, and understand the provider's prompt caching.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Rate Limits, Cost and Speed". Its goal, in the lesson's own words, is: "Survive "slow down" errors, and find out where the time goes." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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
Teacher note: Ask this one question and wait: "Why does a version in every cache key mean we never delete old entries by hand?" A good answer: When a chunk changes, the version changes, so old entries simply stop matching. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Build the version and try prompt caching
Teacher note: Call get_lesson_code(19). New: `scripts/usage_demo.py`, `store.corpus_version`, `llm.last_usage`, and the version in `src/rag/pipeline.py` keys. Ask the learner what they expect to see on the second call, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Run the demo that sends a long, identical system prompt twice:

    python scripts/usage_demo.py

It prints the usage numbers. Look for `cached_tokens`. If it is missing or zero, this model or endpoint does not report it. That is a fine result.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/usage_demo.py` (a command you run)

### Break it
Teacher note: One at a time. Before each test ask what the learner expects to see. Wait for the answer each time.

First, ask a question, edit one document, delete `var/rag.db`, run `python scripts/build_index.py`, and ask again (old chunks of an edited file stay in the index until Lesson 26 fixes that). You should get a fresh answer, not a cached one. Second, ask your teacher to add the current time at the start of the system prompt in `scripts/usage_demo.py`. Why would that defeat a prefix cache?

Next lesson: free tiers say "slow down". What then?

Teacher note: Before you call save_progress, ask this one question and wait: "How often do your documents change, and what would a stale answer cost you?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
