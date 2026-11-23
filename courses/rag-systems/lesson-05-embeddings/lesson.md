# Lesson 5: Embeddings

Goal: Turn text into numbers that capture meaning, and measure how close two texts are.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Vector Store". Its goal, in the lesson's own words, is: "Store chunks with their vectors in a file and search them by meaning." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Meaning as numbers
Teacher note: Ask: "The question says 'send back a tent' and the document says 'returned'. Different words, same meaning. How can a computer match them?" Wait, then explain.

A customer asks "Can I send back a tent I do not like?" The document says "Tents can be returned within 60 days". They share almost no words. Word matching fails. We need to match meaning.

### Vectors and closeness
An **embedding** is a list of numbers (a vector) made by a model from a text. Texts with similar meaning get similar numbers. **Cosine similarity** compares two vectors: 1 means the same direction, near 0 means unrelated.

This model family wants to know the kind of text. Use `"passage"` for text you store and `"query"` for the question. The wrong one lowers quality. Texts go in batches of 32, and text longer than the model limit is cut at the end.

The model used in this course is `nvidia/nemotron-3.5-embed-1b`. Its page, with Python example code, is here: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python

Embedding the same text twice costs twice. A later lesson adds a cache.

**Close meaning means close numbers.**

### A small picture
Imagine a map where every text is a dot. Texts about returns sit in one area. Texts about shipping sit in another. A question is also a dot, and the nearest dots are the best matches.

A real embedding is a map with many more directions than two. It has hundreds or thousands of numbers, and the demo prints how many. The idea is the same: near means similar.

### What embeddings are not
They do not understand like a person. They catch the general meaning, so they can miss exact things such as codes, names and numbers (the lesson "Hybrid Search" fixes that). They can also put "within 14 days" and "after 14 days" close together, because the topic is the same (the lesson "Semantic Cache" shows why that matters). And scores from one model cannot be compared with scores from another model.

### Before the numbers
Teacher note: Ask this one question and wait: "What does a cosine score near 1 tell you, and what does a score near 0 tell you?" A good answer: Near 1: the texts point the same way, so the meaning is very close. Near 0: they are unrelated. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Measure it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(5) once). New: src/rag/retrieval/embed.py (embed_texts, cosine), scripts/similarity_demo.py, numpy in requirements. Copy, adapt the example sentences to the learner's documents. Ask the learner which sentence they think scores highest, wait, then give the command. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    pip install -r requirements.txt
    python scripts/similarity_demo.py

You see the vector length and the sentences from highest to lowest score. Is the top one what you guessed?

### Finding things gets its own folder
Embeddings start a new job: finding the right chunk. Your teacher creates `src/rag/retrieval/`. Embeddings, the store, keyword search and reranking will all live here. When you look for a bug in search, you know which folder to open.

New this lesson:
- `scripts/similarity_demo.py` (a command you run)
- `src/rag/retrieval/embed.py` (finds the right chunks)

### Break it
Teacher note: One test at a time. Before the swap of "passage" and "query" ask whether the scores will go up or down. Before the other-language question ask whether it will still match. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
- Ask the question in another language.
- Use a question with one rare word.
- Swap `"passage"` and `"query"` and compare the scores.

Next: store thousands of these vectors and search them.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Name one pair of words in your documents that mean the same thing but look different." Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
