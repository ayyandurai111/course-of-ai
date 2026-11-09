# Lesson 3: Loading Documents

Goal: Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Chunking". Its goal, in the lesson's own words, is: "Cut documents into small searchable chunks in two ways, and see how size changes the result." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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
Teacher note: Ask this one question and wait: "A scanned PDF is a picture of text. What will your loader find on that page, and why does it matter?" A good answer: No text, so the page is empty and skipped. Nothing from that page can ever be found. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready to load your documents." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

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
Teacher note: One test at a time. Before the PDF ask what each page will look like. Before the page with a table ask whether the table will come out clean. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
- Add a PDF to `data` and run again. Each page is a line with its page number.
- Add an empty file. It is skipped.
- Look at a page with a table. Tables often come out as messy text. Note it, because you may need to fix it later.

Next: a whole page is too big to search well. We will cut documents into chunks.

Teacher note: Before you call save_progress, ask this one question and wait: "Which of your own documents will be the hardest to load cleanly, and why?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
