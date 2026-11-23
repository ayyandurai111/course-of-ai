# Lesson 12: Parent-Child Chunks

Goal: Search with small chunks, but answer with the whole section they came from.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Follow-up Questions". Its goal, in the lesson's own words, is: "Make a chat work, so a short follow-up like "And for shoes?" is understood." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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

### Before parent and child
Teacher note: Ask this one question and wait: "Search runs over the small children, but the prompt shows the parents. What happens when two children share one parent?" A good answer: The parent is shown once. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it and compare
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(12) once). New: `chunking.make_parent_child`, `build_index.py --parent`, `rag.shown_chunks`. Update `my-rag`. Ask which answer the learner expects to be better, then give the commands and wait.

Here the children are only 120 characters. That is small on purpose, so you can see the effect. Delete `var/rag.db`, then run:

    python scripts/build_index.py --parent
    python scripts/ask.py "your question about your documents"

Does the answer have more detail than before?

### Break it
Teacher note: One test at a time. Delete `var/rag.db` between builds. Before the build without `--parent` ask which answer will be better, and why. Wait for the answer each time.

Delete `var/rag.db`, build without `--parent`, ask the same question, and compare the answers. Then ask your teacher what happens if a section is very long (the parent can be too big for the prompt).

Next: so far every question stands alone. The lesson "Follow-up Questions" makes a chat work.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which of your documents has long sections that each tell one story, so parent and child chunks would fit?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
