# Lesson 2: What Is RAG, and When Not to Use It

Goal: See a model guess without your document, answer correctly with it, and know when RAG is the wrong tool.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we run a small test with and without your document now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Guess, then read
Teacher note: Call get_lesson_code(2). The new files are the folder data/ and scripts/ask_plain.py. Put them in my-rag (use the learner's own documents if they have them, and change the file name and question). Ask the learner what they expect the model to say without the document. Wait, then give the command. Do not say it worked until they report. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The new file `scripts/ask_plain.py` asks the same question twice. First with no document. Then with the whole document pasted in.

    python scripts/ask_plain.py

Tell your teacher what you see in each part. Is the first answer sure of itself? Is the second one correct?

### A first folder for commands
This lesson adds your first command, `scripts/ask_plain.py`, and with it a new folder. Two kinds of Python files will live in your project from now on. Files in `src/rag/` are tools that other files import. Files in `scripts/` are things you run. If you can tell them apart at a glance, the project stays easy to read as it grows.

New this lesson:
- `scripts/ask_plain.py` (a command you run)

### Break it
Try these one at a time.
- Ask a question the document does not answer, for example: `python scripts/ask_plain.py "Do you sell kayaks?"`. See what the model does with the document in front of it.
- Ask a long question that needs two documents. Pasting only one file cannot answer it. That is the problem the next lessons solve.

Pasting works for one small file. Next we start to build real retrieval, beginning with how to read many files cleanly.
