# Lesson 22: Facts, Tables and Graphs

Goal: Search table rows, and answer questions that need two facts joined together.

Format: question-led

Teacher note (how to teach): Teach one stage at a time and ask one question per message. The learner guesses before any solution, runs the code and writes the fix. Never create or edit their files. Keep it short and friendly. Praise only real things. Never invent numbers or claims.

## Stage 1: Problem

A team puts a price list into the app as a CSV file.

> **Question:** Which backpack has a lifetime warranty?
> **Answer:** I don't know.

The row is there: Ridge Pack 40L,backpack,lifetime on stitching,$129

Teacher note: Ask: "Why do you think search missed the row?" Then STOP. A good answer: The row is only values with no column names, so nothing says that 'lifetime' is a warranty. If it is wrong, give this hint: "Which word of the question is not in the row?" and ask: "Does the row anywhere say what 'lifetime' refers to?" If wrong again, give the answer kindly and go on. Do not give the solution in this stage.

## Stage 2: Concept

Turn every row into labelled text, "column: value", before indexing. Then the words "warranty" and "lifetime" sit together and search can match them. For exact filters and number comparisons, a normal SQL database is better.

Teacher note: Start by linking this to the learner's guess, in one sentence. Explain briefly. Then ask one multiple-choice question: "Which job is better for a SQL database than for RAG?" A) All products under $200  B) What does the warranty text say?  C) Describe this backpack  D) Find the return policy
Teacher note: The answer is A: All products under $200. Then STOP. If the pick is wrong, give this hint: "Look for an exact filter on numbers." and ask: "Which one needs every row compared with a number?" If wrong again, give the answer kindly and go on.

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

Show this program in the chat. The learner reads it first.

```python
columns = ["product", "category", "warranty", "price"]
row = "Ridge Pack 40L,backpack,lifetime on stitching,$129".split(",")

sentence = "; ".join(f"{c}: {v}" for c, v in zip(columns, row))
print(sentence)
print("warranty" in sentence)
```

Teacher note: Ask: "What do you think it prints?" Then STOP. After the guess, ask them to run it and tell you what they see. Why it prints that: Each value gets its column name, joined with semicolons. If the guess is wrong, give this hint: "zip pairs the first name with the first value." and ask: "What text is produced for the first pair?" If wrong again, explain kindly and let them run it.

Expected output:

```text
product: Ridge Pack 40L; category: backpack; warranty: lifetime on stitching; price: $129
True
```

## Stage 4: Break

Question: what warranty does the pack that costs $129 have? The answer needs two linked facts.

```python
links = {"$129": "ridge pack", "ridge pack": "lifetime warranty"}

node = "$129"
for hop in range(1):
    node = links.get(node, node)

print(node)
```

It prints:

```text
ridge pack
```

Teacher note: Ask: "Which 1 to 3 lines would you change to fix it?" Then STOP. The learner writes the lines. If the fix is wrong, give this hint: "Follow the links further." and ask: "From the price you reach the pack. How many steps to the warranty?" If wrong again, show the model fix kindly and go on. Any fix that works is fine.

Model fix. Replace:

```python
for hop in range(1):
```

With:

```python
for hop in range(2):
```

Fixed output:

```text
lifetime warranty
```

## Stage 5: Wrap

Teacher note: Ask: "In one line: why was one hop not enough?" Then STOP. A good answer: The price and the warranty are in different facts, joined through the product. If it is wrong, give this hint: "Which thing connects the two facts?" and ask: "Does any single link go from the price to the warranty?" If wrong again, give the answer kindly and go on.
Teacher note: After the learner's line, call next_stage with their words. Then give a one-sentence teaser for the next lesson, "Images in RAG". Its goal is: "Make pictures searchable. A vision model writes words about the picture, and an embedding model that reads pictures turns the picture itself into numbers." Promise nothing beyond that.
