# Lesson 7: Retrieve and Answer

Goal: Ask a question and get an answer built from the retrieved chunks, with a list of sources.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we ask your documents a real question now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Ask your documents
Teacher note: Call get_lesson_code(7). New: src/rag/pipeline.py (retrieve, build_prompt, answer) and scripts/ask.py. Copy into my-rag. Ask what the learner expects, then give the command. Wait for the answer and the sources. Do not say it worked first. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/ask.py "How long do I have to return a tent?"

Use one of your own questions. Read the answer, then open the source it names. Does the text really say that?

### The file that joins everything
`src/rag/pipeline.py` joins the pieces: search, build the prompt, ask the model. It sits at the top of the package because it uses everything below it. `scripts/ask.py` is only a thin command on top of it, so a web page or a chat bot could call the same pipeline later.

New this lesson:
- `scripts/ask.py` (a command you run)
- `src/rag/pipeline.py` (shared by the whole package)

### Break it
- Change k in `rag.answer` to 1, then to 8. With 1 the answer may miss something. With 8 more noise comes in.
- Ask something not in your documents. Watch the model try to answer anyway. That is the problem for the next lesson.
