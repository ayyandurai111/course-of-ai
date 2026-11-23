# Lesson 3: Loading Documents

Goal: Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Chunking". Its goal, in the lesson's own words, is: "Cut documents into small searchable chunks in two ways, and see how size changes the result." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Garbage in, garbage out
Teacher note: Tell the story, then ask what the learner thinks happened. Wait. Then explain the points. If the learner has their own documents, say that you will use them next.

A team loads their website page into a search app. Later a customer question returns "Home | Products | Contact | Copyright 2020". The app searched the menu and the footer, because nobody removed them. The model can only be as good as the text it is given.

### What loading does
- **Web pages:** scripts, styles, menus and footers are removed. Only the visible text stays.
- **PDFs:** read page by page. A scanned PDF is a picture of text, so it has no text and gives an empty page. Those pages are skipped.
- **Clean-up:** the function `clean()` fixes extra spaces and blank lines.
- **Source and page:** every item keeps `source` (the file) and `page`, so later answers can say where they came from.

**Good answers start with clean text and a known source.**

### How loading works, step by step
1. Find the files in the data folder.
2. Pick a reader for each type. Text and Markdown are read as they are. Web pages go through a reader that drops scripts, menus and footers. PDFs are read page by page.
3. Clean the text: remove extra spaces and blank lines.
4. Attach the file name and the page to every piece of text.

The result is a list of small records. Each one holds the text, the file name and the page.

### Where it goes wrong
Scanned PDFs have no text, only pictures, so they come out empty. Tables turn into messy lines. Strange characters can appear. Always look at the loaded text before you go on. A bad start cannot be fixed later in the pipeline.

### Before the loader
Teacher note: Ask this one question and wait: "A scanned PDF is a picture of text. What will your loader find on that page, and why does it matter?" A good answer: No text, so the page is empty and skipped. Nothing from that page can ever be found. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready to load your documents." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Load and look
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(3) once). New files: src/rag/ingestion/docs.py, scripts/show_docs.py, data/faq.html. Copy them into my-rag and add the learner's documents to data/. Install the new dependency first (pypdf is in requirements.txt). Ask what the learner expects to see, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    pip install -r requirements.txt
    python scripts/show_docs.py data

You see one line per document or page: the file name, page, number of characters and the first words. Tell your teacher if any file is missing or any text looks strange.

### A home for reading files
Reading documents is the start of a new job, so it gets a new folder: `src/rag/ingestion/`. Everything that brings files in will live there, reading now and cutting in the next lesson. Python treats a folder as a package when it holds a file named `__init__.py`, so your teacher adds an empty one. Your documents sit in `data/`, outside the code, so you can swap them without touching a line of code.

New this lesson:
- `scripts/show_docs.py` (a command you run)
- `src/rag/ingestion/docs.py` (reads and cuts documents)

### Break it
Teacher note: One test at a time. Before the PDF ask what each page will look like. Before the page with a table ask whether the table will come out clean. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
- Add a PDF to `data` and run again. Each page is a line with its page number.
- Add an empty file. It is skipped.
- Look at a page with a table. Tables often come out as messy text. Note it, because you may need to fix it later.

Next: a whole page is too big to search well. We will cut documents into chunks.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which of your own documents will be the hardest to load cleanly, and why?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
