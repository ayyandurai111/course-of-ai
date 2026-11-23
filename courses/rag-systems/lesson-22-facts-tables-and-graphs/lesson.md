# Lesson 22: Facts, Tables and Graphs

Goal: Search table rows, and answer questions that need two facts joined together.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Images in RAG". Its goal, in the lesson's own words, is: "Make pictures searchable. A vision model writes words about the picture, and an embedding model that reads pictures turns the picture itself into numbers." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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

### Before the rows
Teacher note: Ask this one question and wait: "Why does a CSV row become "column: value; column: value" text?" A good answer: So the words "warranty" and "lifetime" sit together and search can match them. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build the rows and the graph
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(22) once). Changed: `src/rag/ingestion/docs.py` now turns each `.csv` row into labelled text. New files: `src/rag/knowledge/graph.py` and `scripts/build_graph.py`; `src/rag/pipeline.py` and `scripts/ask.py` get a `--graph` option. Adapt them to the learner's documents. Give the commands and wait for the output of each. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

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
Teacher note: One test at a time. Before each test ask what the learner expects to see. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
Try these one at a time. First, ask the joined question without `--graph` and compare. Second, ask the teacher to print a few stored triples and find a wrong one. Third, ask a plain question with `--graph` and see if the extra facts help or only add noise.

Next lesson: the documents are not always text. What about pictures?

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which table or spreadsheet do you have, and which question would join two facts from it?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
