# Lesson 22: Facts, Tables and Graphs

Goal: Search table rows, and answer questions that need two facts joined together.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The first guess is optional; after that teach before you ask, and on 'I don't know' explain instead of asking again. The learner runs the code. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team puts a price list into the app as a CSV file.

> **Question:** Which backpack has a lifetime warranty?
> **Answer:** I don't know.

The row is there: Ridge Pack 40L,backpack,lifetime on stitching,$129

Teacher note: Ask, as an optional guess from everyday sense: "Why might the row not be found?" A) The column names were not kept with the values  B) The price is too high  C) Not sure. Then STOP. Any reply is fine. No hint and no retry: go on to the concept. Do not give the solution in this stage.

## Stage 2: Concept

Turn every row into labelled text, "column: value", before indexing. Then the words "warranty" and "lifetime" sit together and search can match them. For exact filters and number comparisons, a normal SQL database is better.

For example, "warranty: lifetime on stitching" keeps the word warranty next to its value.

Splitting on commas breaks when a value holds a comma, so read real files with Python's `csv` module. The first line of the file gives the column names.

    import csv

    with open("products.csv", newline="", encoding="utf-8") as f:
        sentences = ["; ".join(f"{c}: {v}" for c, v in row.items())
                     for row in csv.DictReader(f)]

For "under $200", put prices in SQLite as numbers (turn `"$129"` into `129` first):

    import sqlite3

    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE products (product TEXT, price REAL)")
    db.execute("INSERT INTO products VALUES (?, ?)", ("Ridge Pack 40L", 129))
    rows = db.execute("SELECT product FROM products WHERE price < ?", (200,)).fetchall()

For facts that join, ask the model for triples and keep the well-formed ones:

    import json, re

    reply = ask("Reply only with JSON: [[subject, relation, object], ...] "
                "for the facts in this text:\n" + chunk)
    match = re.search(r"\[.*\]", reply, re.S)
    rows = json.loads(match.group()) if match else []
    triples = [[str(x).lower() for x in t] for t in rows if len(t) == 3]

Then follow the links. `names` are the subjects and objects that appear in the question.

    def facts_for(names, hops=2):
        found, edge = [], set(names)
        for hop in range(hops):
            new = [t for t in triples
                   if (t[0] in edge or t[2] in edge) and t not in found]
            found += new
            edge = {x for t in new for x in (t[0], t[2])}
        return found

Add the returned triples to the prompt as lines of text. Bad JSON raises an error, so catch it. Two spellings of one name will not link.

Teacher note: Teach the text above first. Then ask: "Which job is better for a SQL database than for RAG?" A) All products under $200  B) What does the warranty text say?  C) Describe this backpack. Then STOP. The answer is A. If wrong, give this hint: "Look for an exact filter on numbers." If wrong again, give the answer kindly and go on.

### More, only if the learner asks

Say a team puts a price list into their RAG app as a CSV file. A customer asks, "Which backpack has a lifetime warranty?" The search finds nothing useful. The answer was in the file, but the text was only commas and short words with no labels.

### Make every row a sentence
A raw row has no column names next to its values. So `src/rag/ingestion/docs.py` turns each row into "column: value; column: value" text. For example: `product: Ridge Pack 40L; category: backpack; warranty: lifetime on stitching and zippers; price: $129`. Now the words "warranty" and "lifetime" sit together, and the search can match them.

**Table rows search well only after you turn them into labelled text.**

for exact filters and numbers ("all products under $200"), a normal SQL database is better than RAG.

### Facts that join
Some questions need a join: "What warranty does the pack that costs $129 have?" One chunk knows the price. Another may know the warranty. A knowledge graph stores facts as triples: (subject, relation, object), such as (ridge pack 40l, costs, $129). The model extracts them from each chunk. When a question arrives, the code finds the names in the question and follows links for up to 2 hops. These facts are added to the prompt.

### Limits
The cost: building the graph is one model call per chunk, and the model can make mistakes. Check the triples it stored.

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

columns = ["product", "category", "warranty", "price"]
row = "Ridge Pack 40L,backpack,lifetime on stitching,$129".split(",")

sentence = "; ".join(f"{c}: {v}" for c, v in zip(columns, row))
print("INDEXED:", sentence)
print("ANSWER:", ask(f"Using only this: {sentence}\nWhich backpack has a lifetime warranty?"))
```

How to read it:

- Each value is joined to its column name.
- The labelled text is what gets indexed and shown.
- Use a SQL database for number filters like "under $200".

Teacher note: Show the program and "How to read it". Ask: "Will the word "warranty" be in the indexed text?" Then STOP. The answer: Yes: the column name is added in front of its value. If wrong, give this hint: "Look at how `sentence` is built." If wrong again, explain kindly. Then ask them to run it. Real wording and numbers will differ.

Example output (illustrative; yours will differ):

```text
INDEXED: product: Ridge Pack 40L; category: backpack; warranty: lifetime on stitching; price: $129
ANSWER: The Ridge Pack 40L has a lifetime warranty on stitching.
```

## Stage 4: Wrap

Teacher note: Ask: "In one line: why keep column names with the values?" Then STOP. A good answer: The name and the value stay together, so search and the model know what each value means. If it is wrong, give this hint: "What would a search for warranty match?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Images in RAG". Its goal is: "Make pictures searchable. A vision model writes words about the picture, and an embedding model that reads pictures turns the picture itself into numbers." Promise nothing beyond that.
