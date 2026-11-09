# Lesson 14: Query Expansion

Goal: Search with several rewordings of a question, or with an invented answer, to find more.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Measure Retrieval". Its goal, in the lesson's own words, is: "Give your RAG app a score for retrieval quality, so you can tell if a change helps." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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

### Before the two tricks
Teacher note: Ask this one question and wait: "When would multi-query or HyDE not help?" A good answer: For a clear, exact question. They only add calls and waiting. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Try both
Teacher note: Call get_lesson_code(14). New: `query.multi_query`, `query.hyde`, `rag.retrieve(mode=...)`, `ask.py --multi / --hyde`. Update `my-rag`. Ask which one the learner expects to win. Give the commands and wait.

Your teacher updates `src/rag/retrieval/query.py`, `src/rag/pipeline.py` and `scripts/ask.py`. Run both:

    python scripts/ask.py --multi "your vague question"
    python scripts/ask.py --hyde "your vague question"

Compare the Sources with a plain `python scripts/ask.py "your vague question"`.

### Break it
Teacher note: One test at a time. Before using `--multi` on a clear question ask whether it will help. Wait for the answer each time.

First, use a clear, exact question with `--multi`. You probably gain nothing and wait longer. Second, use a very vague one and see if the Sources get better. Keep what helps on your own questions. Lesson 15 shows how to measure this, instead of guessing.

Teacher note: Before you call save_progress, ask this one question and wait: "Write one short, vague question that your users might really type." Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
