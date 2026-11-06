# Lesson 12: Parent-Child Chunks

Goal: Search with small chunks, but answer with the whole section they came from.

## Step 1: Search small, answer big
Teacher note: Tell the story. Then ask: "Small chunks match well but are too short to answer from. Big chunks are good to read but match badly. How could we get both?" Wait. Then explain the parts below one at a time.

A developer has a problem with chunk size. Small chunks match a question very precisely. But a small chunk is too short for the model to answer well. Big chunks give the model enough to read, but they match less precisely because they hold many ideas.

So use both. Cut each section into small child chunks, and search those. Each child also stores its parent: the whole section. When a child matches, the prompt shows the parent. If two children share a parent, it is shown once.

**Small chunks find. Big chunks answer.**

### How parent and child work together
When you build the index, each section is cut into small children (here 120 characters). Each child is saved with a link to its parent, the whole section. At question time, search runs over the children only. For each match, the app swaps the child for its parent. If two children share a parent, the parent is sent once.

### Choosing the sizes
Children should be small enough to hold one idea. Parents should be big enough to hold the full answer, but not so big that they fill the prompt. A very long section makes a very long parent, which costs more and adds noise.

### When to use it
It works well for long documents where each section tells one story, such as policies and manuals. For short notes it adds little.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we build the index with parent and child chunks and compare the answers now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build it and compare
Teacher note: Call get_lesson_code(12). New: `chunking.make_parent_child`, `build_index.py --parent`, `rag.shown_chunks`. Update `my-rag`. Ask which answer the learner expects to be better, then give the commands and wait.

Here the children are only 120 characters. That is small on purpose, so you can see the effect. Delete `var/rag.db`, then run:

    python scripts/build_index.py --parent
    python scripts/ask.py "your question about your documents"

Does the answer have more detail than before?

### Break it
Teacher note: One test at a time. Delete `var/rag.db` between builds.

Delete `var/rag.db`, build without `--parent`, ask the same question, and compare the answers. Then ask your teacher what happens if a section is very long (the parent can be too big for the prompt).

Next: so far every question stands alone. Lesson 13 makes a chat work.
