# Lesson 14: Query Expansion

Goal: Search with several rewordings of a question, or with an invented answer, to find more.

## Step 1: Two clever tricks
Teacher note: Tell the story. Ask the learner for a short or vague question they might ask about their documents. Wait.

A user types: "stuff broke, money back?" The documents say "defective items" and "refund". Few words match, and the question is short and vague. Two tricks help.

### Multi-query
The model writes 3 other ways to ask the same question. We search with all 4 and merge the lists with reciprocal rank fusion.

### HyDE
HyDE means hypothetical document embeddings. The model writes a short fake answer. It may be wrong, and that is fine. We search with it as a passage, because an answer looks more like a document than a question does.

**If the question does not look like the documents, change the question.**

The cost: extra model calls and more waiting. Use them for short, vague questions or when users use other words than your documents. A clear question gains nothing.

### Multi-query in more detail
The model writes 3 other ways to ask the same thing. All 4 questions are searched. The 4 result lists are merged with reciprocal rank fusion (Lesson 9). A chunk that shows up in several lists rises to the top.

### HyDE in more detail
The model writes a short pretend answer. It may be wrong. We embed the pretend answer as a passage and use it to search. It works because an answer looks more like your documents, in style and in words, than a short question does. The pretend answer is used only for searching. It is never a source.

### Which one to choose
Multi-query helps when the question is vague or uses other words than your documents. HyDE helps when the question is very short. Both add model calls and waiting. If your questions are already clear, skip both.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we try both tricks on a vague question now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Try both
Teacher note: Call get_lesson_code(14). New: `query.multi_query`, `query.hyde`, `rag.retrieve(mode=...)`, `ask.py --multi / --hyde`. Update `my-rag`. Ask which one the learner expects to win. Give the commands and wait.

Your teacher updates `src/rag/retrieval/query.py`, `src/rag/pipeline.py` and `scripts/ask.py`. Run both:

    python scripts/ask.py --multi "your vague question"
    python scripts/ask.py --hyde "your vague question"

Compare the Sources with a plain `python scripts/ask.py "your vague question"`.

### Break it
Teacher note: One test at a time.

First, use a clear, exact question with `--multi`. You probably gain nothing and wait longer. Second, use a very vague one and see if the Sources get better. Keep what helps on your own questions. Lesson 15 shows how to measure this, instead of guessing.
