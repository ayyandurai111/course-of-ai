# Lesson 3: Loading Documents

Goal: Read text, Markdown, web pages and PDFs into clean text, where every piece remembers its file and page.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team loads its website page into a search app.

> **Question:** Can I return a tent?
> **Answer:** Home | Products | Contact | Copyright 2020

That is not an answer at all.

Teacher note: Ask, as an optional guess from everyday sense: "Why might the app answer with menu words?" A) The menu was loaded as text along with the page  B) The model likes menus  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

The model can only be as good as the text it is given. Loading must keep the visible content and drop scripts, styles, menus and footers. Every piece also keeps its `source` file and `page`, so an answer can say where it came from.

For example, on a shop page the return rule is content, but "Home | Products" is only the menu.

The shop's page is only one kind of file, so here is how to open the others and keep `source` and `page`. Install the PDF reader with `pip install pypdf`.

    import re
    from pypdf import PdfReader

    def clean(text):
        text = re.sub(r"[ \t]+", " ", text)          # extra spaces
        return re.sub(r"\n\s*\n+", "\n\n", text).strip()   # extra blank lines

    def read_pages(path):
        if path.suffix.lower() == ".pdf":
            return [page.extract_text() for page in PdfReader(path).pages]
        return [path.read_text(encoding="utf-8")]    # .txt and .md

Then walk the `data` folder. `rglob("*")` also looks inside subfolders.

    from pathlib import Path

    records = []
    for path in Path("data").rglob("*"):
        if path.suffix.lower() in (".txt", ".md", ".pdf"):
            for number, text in enumerate(read_pages(path), 1):
                if clean(text):                      # skips empty pages
                    records.append({"source": str(path), "page": number,
                                    "text": clean(text)})

You get one record per page, like `{"source": "data/faq.md", "page": 1, "text": "..."}`. Web pages (`.html`) go through the reader in the Code stage. A text file that is not UTF-8 raises `UnicodeDecodeError`.

Teacher note: Teach the text above first. Then ask: "What should a web page loader keep?" A) Everything in the file  B) The visible content without menus and footers  C) Only the title. Then STOP. The answer is B. If wrong, give this hint: "Think about what a reader came to the page for." If wrong again, give the answer kindly and go on.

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

Run this with the same setup as lesson 1: `openai` installed and `NVIDIA_API_KEY` set.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])

MODEL = os.environ.get("NVIDIA_MODEL", "mistralai/mistral-large-4-1t-a52b")

def ask(prompt):
    reply = client.chat.completions.create(
        model=MODEL, messages=[{"role": "user", "content": prompt}])
    return reply.choices[0].message.content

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
record = {"source": "faq.html", "page": 1, "text": " ".join(reader.text)}
print("LOADED:", record)
print("ANSWER:", ask(f"Using only this text: {record['text']}\nCan I return a tent?"))
```

How to read it:

- `SKIP` lists the parts of a web page to throw away.
- `Reader` keeps text only when it is outside those parts.
- `record` stores the text with its file and page.
- Only the clean text goes to the model.

The reader above works in a way that is easy to miss: you never call its three `handle_` methods yourself. (The setup steps are in the Code stage of lesson 2.)

1. `class Reader(HTMLParser)` makes your own version of Python's built-in HTML parser.
2. `reader.feed(page)` reads the page from left to right and calls your methods as it goes.
3. At `<nav>` it calls `handle_starttag("nav", [])`. For `Home | Products` it calls `handle_data`. At `</nav>` it calls `handle_endtag("nav")`.
4. `tag in SKIP` is `True` or `False`, which count as 1 and 0. So `skipping` goes up inside a menu and back to 0 after it.

What can go wrong: `text = []` written directly in the class is shared by every `Reader`. To load many pages, create it inside `__init__` (call `super().__init__()` first, then set `self.text = []`).

Teacher note: Show the program and "How to read it". Ask: "Will the word "Copyright" reach the model?" Then STOP. The answer: No: it is inside the footer, which is skipped. If wrong, give this hint: "Check which tags are in SKIP." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
LOADED: {'source': 'faq.html', 'page': 1, 'text': 'Tents: 60 day returns.'}
ANSWER: Yes. Tents can be returned within 60 days.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why does every piece keep its file and page?" Then STOP. A good answer: So an answer can say where it came from and a person can check it. If it is wrong, give this hint: "What should an answer be able to show?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Chunking". Its goal is: "Cut documents into small searchable chunks in two ways, and see how size changes the result." Promise nothing beyond that.
