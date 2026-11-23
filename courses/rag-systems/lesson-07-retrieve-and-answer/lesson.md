# Lesson 7: Retrieve and Answer

Goal: Ask a question and get an answer built from the retrieved chunks, with a list of sources.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Grounded Answers". Its goal, in the lesson's own words, is: "Make the app say "I don't know" when the documents do not hold the answer, instead of guessing." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Number the evidence
Teacher note: Ask: "How do we make the model use only the pieces we found, and let a person check them?" Wait, then explain.

Now we join everything. The app finds the top k chunks for the question. It puts them in the prompt as numbered pieces, [1], [2], and so on. It asks the model to answer from them and to mention the numbers. After the answer, the app prints the list of sources.

### Why show sources
A person can open the file and check the answer. Without sources, a wrong answer looks the same as a right one.

**Always show the sources.**

### The prompt, piece by piece
The app builds one prompt with three parts: the rules for the model, the numbered chunks [1], [2], [3], and the question. The model reads all of it and writes the answer, mentioning the numbers it used. Then the app prints the list of sources from the same numbers.

### Choosing k
k is how many chunks you send. If it is too small, the answer may miss a fact. If it is too big, noise comes in, the prompt gets long and the cost goes up. A small number such as 3 or 4 is a good start.

### What can go wrong
If the right chunk is not in the list, the model cannot use it. If a wrong chunk is in the list, the model may use it. The model may also add words that are in no chunk. The next lessons deal with each of these problems.

### Before the first answer
Teacher note: Ask this one question and wait: "Why does the prompt number the chunks [1], [2], and why does the app print the sources after the answer?" A good answer: So a person can open the file and check the answer. Without sources, a wrong answer looks the same as a right one. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Ask your documents
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(7) once). New: src/rag/pipeline.py (retrieve, build_prompt, answer) and scripts/ask.py. Copy into my-rag. Ask what the learner expects, then give the command. Wait for the answer and the sources. Do not say it worked first. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/ask.py "How long do I have to return a tent?"

Use one of your own questions. Read the answer, then open the source it names. Does the text really say that?

### The file that joins everything
`src/rag/pipeline.py` joins the pieces: search, build the prompt, ask the model. It sits at the top of the package because it uses everything below it. `scripts/ask.py` is only a thin command on top of it, so a web page or a chat bot could call the same pipeline later.

New this lesson:
- `scripts/ask.py` (a command you run)
- `src/rag/pipeline.py` (shared by the whole package)

### Break it
Teacher note: One test at a time. Before k = 1 and k = 8 ask which will answer better. Before the unrelated question ask what the model will do. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
- Change k in `rag.answer` to 1, then to 8. With 1 the answer may miss something. With 8 more noise comes in.
- Ask something not in your documents. Watch the model try to answer anyway. That is the problem for the next lesson.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which question from your own documents will you ask first, and which source do you expect to see?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
