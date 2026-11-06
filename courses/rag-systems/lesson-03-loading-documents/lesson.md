# Lesson 3: Loading Documents

Goal: Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page.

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

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we load your documents and look at the result now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Load and look
Teacher note: Call get_lesson_code(3). New files: src/rag/ingestion/docs.py, scripts/show_docs.py, data/faq.html. Copy them into my-rag and add the learner's documents to data/. Install the new dependency first (pypdf is in requirements.txt). Ask what the learner expects to see, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    pip install -r requirements.txt
    python scripts/show_docs.py data

You see one line per document or page: the file name, page, number of characters and the first words. Tell your teacher if any file is missing or any text looks strange.

### A home for reading files
Reading documents is the start of a new job, so it gets a new folder: `src/rag/ingestion/`. Everything that brings files in will live there, reading now and cutting in the next lesson. Python treats a folder as a package when it holds a file named `__init__.py`, so your teacher adds an empty one. Your documents sit in `data/`, outside the code, so you can swap them without touching a line of code.

New this lesson:
- `scripts/show_docs.py` (a command you run)
- `src/rag/ingestion/docs.py` (reads and cuts documents)

### Break it
- Add a PDF to `data` and run again. Each page is a line with its page number.
- Add an empty file. It is skipped.
- Look at a page with a table. Tables often come out as messy text. Note it, because you may need to fix it later.

Next: a whole page is too big to search well. We will cut documents into chunks.
