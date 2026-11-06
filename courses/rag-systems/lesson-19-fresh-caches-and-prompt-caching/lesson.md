# Lesson 19: Fresh Caches and Prompt Caching

Goal: Make sure caches never serve answers from old documents, and understand the provider's prompt caching.

## Step 1: The cache that remembers old facts
Teacher note: Tell the story. Ask the learner how the app could know a document changed. Wait. Then explain the version and the provider prompt caching, one part at a time.

A team changes its return rule from 30 days to 60. The documents are updated. But the cache still holds yesterday's answer, "30 days", and keeps serving it. Nothing is broken. The cache simply does not know.

### Put a version in every key
`store.corpus_version()` makes a short fingerprint from all chunk ids. If any chunk is added, removed or edited, the version changes. We put it in every cache key and in the semantic cache scope. **Old entries are never deleted by hand. They just stop matching.**

### Provider prompt caching is something else
Some providers store the processed start of your prompt (the prefix) and charge less when the next prompt starts the same way. That cache belongs to the provider. You cannot read it. You can only help it by keeping the start of your prompt identical. It needs an identical start, and some providers need a minimum length and drop entries after a few minutes. Not every model supports it. So put stable parts first (system rules) and changing parts last (context, question). Never put a timestamp or a user ID at the start.

### Watch out
Without a version, nothing is broken and nothing warns you. The app just gives old answers. That is why the version goes into every key from the start.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we make the caches safe against old documents and test prompt caching now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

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
Teacher note: One at a time.

First, ask a question, edit one document, delete `var/rag.db`, run `python scripts/build_index.py`, and ask again (old chunks of an edited file stay in the index until Lesson 26 fixes that). You should get a fresh answer, not a cached one. Second, ask your teacher to add the current time at the start of the system prompt in `scripts/usage_demo.py`. Why would that defeat a prefix cache?

Next lesson: free tiers say "slow down". What then?
