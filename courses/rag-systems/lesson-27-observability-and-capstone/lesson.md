# Lesson 27: Observability and Capstone

Goal: See every question your app answers, and block changes that make it worse.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: this is the last lesson of the course. Before you call save_progress, say honestly in two or three sentences what the learner has built and learned across the course. Do not invent a next lesson.

## Step 1: Trace every question
Teacher note: Ask: "A user says an answer was wrong yesterday. What would you need to know to find out why?" Wait. Then explain the parts below one at a time.

Say a developer gets a complaint about a wrong answer, but nothing was saved. She cannot see what was retrieved or how long it took. So the app writes one JSON line per question to `var/trace.log`: question, groups, mode, cache result, stage times, chunk ids, corpus version, and whether the answer was "I don't know".

Many "I don't know" lines may mean documents are missing. Slow stages show where to optimise.

What not to log: secrets and personal data. Logs live longer than you expect. Questions can contain private details, so decide who may read `var/trace.log`.

### Two tools for one goal
A trace tells you what happened after the fact. A quality gate stops a bad change before it goes out: it runs your test questions and fails if the score is too low. In this lesson you build both, and then you check your whole project against a short list.

### Before the tracing
Teacher note: Ask this one question and wait: "Which things should you never write to the trace log?" A good answer: Secrets and personal data. Logs live longer than you expect. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Build the tracing
Teacher note: Call `get_lesson_code(27)`. New: `src/rag/observability/tracing.py`, `scripts/trace_report.py`, and a `tracing.log(...)` call in `src/rag/pipeline.py` (it writes `var/trace.log`). Have the learner ask 4 or 5 questions with `python scripts/ask.py`, then run the report.

After 4 or 5 questions, run the report:

    python scripts/trace_report.py

Read it together. Which stage is slowest? Are there many "I don't know" lines?

## Step 3: A quality gate and the capstone
Teacher note: Explain the gate, have the learner run it, then go through the checklist together, one item at a time, asking the learner to show proof (a command or a result). Do not tick an item before they report. At the end ask: "Which two items on the checklist is your app still missing?" Wait for the answer. It is the learner's to-do list. This is the closing question for the course, so after it, call save_progress.

`scripts/ci_eval.py` checks hit@4 on `evals/eval_set.json` and exits with code 1 if it is below `MIN_HIT_RATE` (default 0.8).

    python scripts/ci_eval.py

Run it before every release, and in CI (automatic checks on each change) after any change to chunking, models or prompts.

### Capstone checklist
Documents loaded. Chunks sensible. Hybrid search and rerank. Grounded answers with sources. Retrieval and answer evaluation. Caches with versions. Retries. Security scan. Permissions. Incremental ingest. Traces. The gate.

Where next: a bigger vector database, streaming answers, and real users.

### Your finished project
You did not copy this tree from a book. You grew it, one need at a time:

    my-rag/
      src/rag/            code you import (the package)
        config.py llm.py retry.py pipeline.py
        ingestion/        read, clean, cut, add notes, handle pictures, re-index
        retrieval/        embeddings, vector store, keyword search, rerank, query rewriting
        caching/          answer, embedding and semantic caches
        agents/           the agent that chooses its own searches
        knowledge/        facts and links
        security/         scanning and wrapping untrusted text
        observability/    timer and tracing
      scripts/            commands you run
      tests/              fast checks that need no network
      data/               your documents
      evals/              questions that measure quality
      examples/           the poisoned file for the attack demo
      var/                files the app makes (not in git)
      pyproject.toml      makes `rag` importable with `pip install -e .`
      .env  .gitignore    secrets and what stays out of git

Two rules carry the whole design: code you import and code you run live apart, and files the program makes live apart from files you write.
