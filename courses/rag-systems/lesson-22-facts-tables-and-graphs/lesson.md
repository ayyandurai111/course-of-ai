# Lesson 22: Facts, Tables and Graphs

Goal: Search table rows, and answer questions that need two facts joined together.

## Step 1: Rows as sentences, and facts that join
Teacher note: Tell the story, then ask the learner: "A spreadsheet row looks like `Ridge Pack 40L,backpack,lifetime on stitching,$129`. Would you expect search to understand it?" Wait for the answer. Then explain what we will change in how `.csv` files are read. Then ask: "What question needs two facts from two places?" Wait, then explain the knowledge graph.

Say a team puts a price list into their RAG app as a CSV file. A customer asks, "Which backpack has a lifetime warranty?" The search finds nothing useful. The answer was in the file, but the text was only commas and short words with no labels.

### Make every row a sentence
A raw row has no column names next to its values. So `src/rag/ingestion/docs.py` turns each row into "column: value; column: value" text. For example: `product: Ridge Pack 40L; category: backpack; warranty: lifetime on stitching and zippers; price: $129`. Now the words "warranty" and "lifetime" sit together, and the search can match them.

**Table rows search well only after you turn them into labelled text.**

Be honest with the learner: for exact filters and numbers ("all products under $200"), a normal SQL database is better than RAG.

### Facts that join
Some questions need a join: "What warranty does the pack that costs $129 have?" One chunk knows the price. Another may know the warranty. A knowledge graph stores facts as triples: (subject, relation, object), such as (ridge pack 40l, costs, $129). The model extracts them from each chunk. When a question arrives, the code finds the names in the question and follows links for up to 2 hops. These facts are added to the prompt.

### Limits
The cost: building the graph is one model call per chunk, and the model can make mistakes. Check the triples it stored.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we turn table rows into sentences and build a small knowledge graph now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build the rows and the graph
Teacher note: Call `get_lesson_code(22)`. Changed: `src/rag/ingestion/docs.py` now turns each `.csv` row into labelled text. New files: `src/rag/knowledge/graph.py` and `scripts/build_graph.py`; `src/rag/pipeline.py` and `scripts/ask.py` get a `--graph` option. Adapt them to the learner's documents. Give the commands and wait for the output of each. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Run these commands:

    python scripts/build_index.py
    python scripts/build_graph.py
    python scripts/ask.py --graph "What warranty does the pack that costs $129 have?"

Ask the learner to guess whether the answer will be right without `--graph`. Wait for their report.

### Facts and the links between them
The small knowledge graph lives in `src/rag/knowledge/`. Turning rows into sentences is only a loader, so it stays in `ingestion/`.

New this lesson:
- `scripts/build_graph.py` (a command you run)
- `src/rag/knowledge/graph.py` (facts and links)

### Break it
Try these one at a time. First, ask the joined question without `--graph` and compare. Second, ask the teacher to print a few stored triples and find a wrong one. Third, ask a plain question with `--graph` and see if the extra facts help or only add noise.

Next lesson: the documents are not always text. What about pictures?
