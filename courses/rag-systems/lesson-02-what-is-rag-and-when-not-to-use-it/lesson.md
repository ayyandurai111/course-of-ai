# Lesson 2: What Is RAG, and When Not to Use It

Goal: See a model guess without your document, answer correctly with it, and know when RAG is the wrong tool.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Loading Documents". Its goal, in the lesson's own words, is: "Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The confident guess
Teacher note: Tell the story, then ask the learner: "What would you do to make the model answer correctly?" Wait. Then explain the three letters of RAG. Cover the four "not RAG" cases quickly, one line each.

A team builds a helper for their shop. A customer asks: "How many days do I have to return a tent?" The model answers "30 days". The real rule says 60 days. The model was not lying. It only knows what it read during training, it never read this shop's rules, and so it guessed.

### Retrieve, Augment, Generate
RAG has three steps. **Retrieve**: find the right pieces of your documents. **Augment**: put those pieces into the prompt. **Generate**: the model writes the answer from them.

**RAG gives the model the right pages at question time.**

### When not to use RAG
- The documents are tiny. Just paste them all into the prompt. That is what the first example does.
- The question needs the whole document, like "summarise this". Retrieved pieces miss the rest.
- You want the model to learn a skill or a style. That is fine-tuning (more training), not RAG.
- The data changes every second, like stock prices. Ask a database instead.

### How the three steps fit together
Think of an open-book exam. The model is the student. **Retrieve** is finding the right page in the book. **Augment** is putting that page on the desk next to the question. **Generate** is writing the answer while looking at the page.

A student who cannot find the right page still writes a poor answer. This is the main weak point of RAG: the answer is only as good as the pages that were found.

### What RAG does not do
RAG does not teach the model a new skill. It does not make the model always right, because the model can still misread a page. And it does not remove the need to check. Each lesson in this course makes one of these weak points stronger.

### Before the test
Teacher note: Ask this one question and wait: "In RAG, what do Retrieve, Augment and Generate each do? You can use the open-book exam picture." A good answer: Retrieve finds the right pages. Augment puts them in the prompt next to the question. Generate writes the answer from them. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for a small test." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Guess, then read
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(2) once). The new files are the folder data/ and scripts/ask_plain.py. Put them in my-rag (use the learner's own documents if they have them, and change the file name and question). Ask the learner what they expect the model to say without the document. Wait, then give the command. Do not say it worked until they report. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The new file `scripts/ask_plain.py` asks the same question twice. First with no document. Then with the whole document pasted in.

    python scripts/ask_plain.py

Tell your teacher what you see in each part. Is the first answer sure of itself? Is the second one correct?

### A first folder for commands
This lesson adds your first command, `scripts/ask_plain.py`, and with it a new folder. Two kinds of Python files will live in your project from now on. Files in `src/rag/` are tools that other files import. Files in `scripts/` are things you run. If you can tell them apart at a glance, the project stays easy to read as it grows.

New this lesson:
- `scripts/ask_plain.py` (a command you run)

### Break it
Teacher note: One test at a time. Before the long question ask: "Can one pasted file answer a question that needs two documents?" Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
Try these one at a time.
- Ask a question the document does not answer, for example: `python scripts/ask_plain.py "Do you sell kayaks?"`. See what the model does with the document in front of it.
- Ask a long question that needs two documents. Pasting only one file cannot answer it. That is the problem the next lessons solve.

Pasting works for one small file. Next we start to build real retrieval, beginning with how to read many files cleanly.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is one question about your own documents that a pasted file could not answer?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
