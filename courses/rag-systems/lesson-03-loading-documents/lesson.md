# Lesson 3: Loading Documents

Goal: Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team loads its website page into a search app.

> **Question:** Can I return a tent?
> **Answer:** Home | Products | Contact | Copyright 2020

That is not an answer at all.

Teacher note: Ask: "Why do you think the app answered with this?" Then STOP. A good answer: The menu and footer were loaded as text, so the app searched them. If it is wrong, give this hint: "Where on a web page do those words usually sit?" and ask: "Is that text part of the article, or part of the page around it?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

The model can only be as good as the text it is given. Loading must keep the visible content and drop scripts, styles, menus and footers. Every piece also keeps its `source` file and `page`, so an answer can say where it came from.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "What should a web page loader keep?" A) Everything in the file  B) The visible content without menus and footers  C) Only the title  D) The scripts, because they build the page
Teacher note: The answer is B: The visible content without menus and footers. Then STOP. If the pick is wrong, give this hint: "Think about what a reader came to the page for." and ask: "Which part of a page answers a customer's question?" If wrong again, give the answer kindly and go on.

### More, only if the learner asks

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

## Stage 3: Code

Show this program in the chat. The learner reads it first.

```python
from html.parser import HTMLParser

page = "<nav>Home | Products</nav><p>Tents: 60 day returns.</p><footer>Copyright 2020</footer>"
SKIP = {"script", "style", "nav", "footer"}

class Reader(HTMLParser):
    skipping, text = 0, []
    def handle_starttag(self, tag, attrs):
        self.skipping += tag in SKIP
    def handle_endtag(self, tag):
        self.skipping -= tag in SKIP
    def handle_data(self, data):
        if not self.skipping:
            self.text.append(data)

reader = Reader()
reader.feed(page)
print({"source": "faq.html", "page": 1, "text": " ".join(reader.text)})
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Text inside nav and footer is skipped, so only the paragraph stays, with its source and page. If the guess is wrong, give this hint: "Check which tags are in SKIP." and ask: "Which of the three pieces of text is not inside a skipped tag?" If wrong again, explain kindly and let them run it.

Expected output:

```text
{'source': 'faq.html', 'page': 1, 'text': 'Tents: 60 day returns.'}
```

## Stage 4: Break

Now a PDF arrives. Page 2 is a scan: a picture of text.

```python
pages = ["Returns are free.", "   ", "Shipping takes 2 to 4 days."]

records = []
for number, text in enumerate(pages, start=1):
    records.append({"page": number, "text": text})

print("records:", len(records))
```

It prints:

```text
records: 3
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "An empty page has nothing to search." and ask: "What should the loop do when the text is only spaces?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
    records.append({"page": number, "text": text})
```

With:

```python
    if not text.strip():
        continue
    records.append({"page": number, "text": text})
```

Fixed output:

```text
records: 2
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why can nothing on a scanned page be found?" Then STOP. A good answer: It is a picture, so there is no text to load. If it is wrong, give this hint: "Think about what the loader reads." and ask: "Are there any letters in a photo, from the program's point of view?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Chunking". Its goal is: "Cut documents into small searchable chunks in two ways, and see how size changes the result." Promise nothing beyond that.
