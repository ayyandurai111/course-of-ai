# Lesson 13: Follow-up Questions

Goal: Make a chat work, so a short follow-up like "And for shoes?" is understood.

## Step 1: A question with no meaning
Teacher note: Tell the story. Ask what the search would see for "And for shoes?" and wait.

A customer asks: "How long do I have to return a tent?" Then: "And for shoes?" Alone, the second question has no meaning. Search finds nothing useful, because "and for shoes" does not say what is being asked.

The fix is a rewrite step. Before searching, the model reads the last 3 turns of the chat and rewrites the follow-up as a standalone question: "How long do I have to return shoes?" We search with that one. If the question is already clear, it stays the same.

**Search needs a question that makes sense alone.**

It costs one extra model call per follow-up.

### What the rewrite sees
The model gets the last 3 turns of the chat and the new question. It writes back one standalone question. "And for shoes?" after a tent question becomes "How long do I have to return shoes?" If the question already makes sense alone, it comes back unchanged.

### Limits
It costs one extra model call for every follow-up. The rewrite can be wrong, for example when the topic changed and the model mixes the old topic into the new question. It looks only at the last 3 turns, so something said ten turns ago is lost. The app prints "searching for:" so you can see the rewrite and spot mistakes.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we build the chat and try a follow-up question now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Chat with your documents
Teacher note: Call get_lesson_code(13). New: src/rag/retrieval/query.py (`standalone_question`) and scripts/chat.py. Update `my-rag`. Ask the learner to pick a question and a follow-up. Give the command and wait. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Your teacher adds `src/rag/retrieval/query.py` and `scripts/chat.py`. Run:

    python scripts/chat.py

Ask a question about your documents, then a short follow-up. The app prints "searching for:" with the rewritten question. Tell your teacher what it printed.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/chat.py` (a command you run)
- `src/rag/retrieval/query.py` (finds the right chunks)

### Break it
Teacher note: One test at a time.

First, start a new chat and begin with a follow-up like "And for shoes?" There is no earlier turn, so there is nothing to fix. Second, change the topic in the middle. Does the rewrite mix the old topic into the new question?

Next: sometimes the question is clear but uses different words than the documents. Lesson 14 tries rewording it.
