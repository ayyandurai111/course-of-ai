# Lesson 13: Follow-up Questions

Goal: Make a chat work, so a short follow-up like "And for shoes?" is understood.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Query Expansion". Its goal, in the lesson's own words, is: "Search with several rewordings of a question, or with an invented answer, to find more." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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

### Before the chat
Teacher note: Ask this one question and wait: "What can go wrong with the rewrite step?" A good answer: It costs a model call, it can mix an old topic into a new question, and it sees only the last 3 turns. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Chat with your documents
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(13) once). New: src/rag/retrieval/query.py (`standalone_question`) and scripts/chat.py. Update `my-rag`. Ask the learner to pick a question and a follow-up. Give the command and wait. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Your teacher adds `src/rag/retrieval/query.py` and `scripts/chat.py`. Run:

    python scripts/chat.py

Ask a question about your documents, then a short follow-up. The app prints "searching for:" with the rewritten question. Tell your teacher what it printed.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/chat.py` (a command you run)
- `src/rag/retrieval/query.py` (finds the right chunks)

### Break it
Teacher note: One test at a time. Before the first follow-up with no earlier turn ask what the rewrite can do. Before the topic change ask whether the old topic will leak in. Wait for the answer each time.

First, start a new chat and begin with a follow-up like "And for shoes?" There is no earlier turn, so there is nothing to fix. Second, change the topic in the middle. Does the rewrite mix the old topic into the new question?

Next: sometimes the question is clear but uses different words than the documents. The lesson "Query Expansion" tries rewording it.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What follow-up question will your users ask right after their first one?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
