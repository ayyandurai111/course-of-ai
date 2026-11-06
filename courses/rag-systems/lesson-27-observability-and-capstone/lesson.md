# Lesson 27: Observability and Capstone

Goal: See every question your app answers, and block changes that make it worse.

## Step 1: Trace every question
Teacher note: Ask: "A user says an answer was wrong yesterday. What would you need to know to find out why?" Wait. Then explain the parts below one at a time.

Say a developer gets a complaint about a wrong answer, but nothing was saved. She cannot see what was retrieved or how long it took. So the app writes one JSON line per question to `var/trace.log`: question, groups, mode, cache result, stage times, chunk ids, corpus version, and whether the answer was "I don't know".

Many "I don't know" lines may mean documents are missing. Slow stages show where to optimise.

What not to log: secrets and personal data. Logs live longer than you expect. Questions can contain private details, so decide who may read `var/trace.log`.

### Two tools for one goal
A trace tells you what happened after the fact. A quality gate stops a bad change before it goes out: it runs your test questions and fails if the score is too low. In this lesson you build both, and then you check your whole project against a short list.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add tracing and the quality gate, and finish your project now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build the tracing
Teacher note: Call `get_lesson_code(27)`. New: `src/rag/observability/tracing.py`, `scripts/trace_report.py`, and a `tracing.log(...)` call in `src/rag/pipeline.py` (it writes `var/trace.log`). Have the learner ask 4 or 5 questions with `python scripts/ask.py`, then run the report.

After 4 or 5 questions, run the report:

    python scripts/trace_report.py

Read it together. Which stage is slowest? Are there many "I don't know" lines?

## Step 3: A quality gate and the capstone
Teacher note: Explain the gate, have the learner run it, then go through the checklist together, one item at a time, asking the learner to show proof (a command or a result). Do not tick an item before they report.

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
