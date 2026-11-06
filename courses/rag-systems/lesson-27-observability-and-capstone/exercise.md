# Your turn: Lesson 27 (capstone)

Write 20 real questions for your own documents, each with the file that answers it. Ask your teacher to put them in `evals/eval_set.json`.

Check: run `python scripts/ci_eval.py`. Expected: hit@4 is at least 80% and the exit code is 0. If not, read `scripts/trace_report.py` and the failing questions, and ask your teacher to fix chunking or documents.

Think: which change would you make next, and how will the gate tell you if it was a mistake?

A good result: a green gate on questions you wrote yourself.

Your agent can now: log every question, measure its own quality, and block a release that gets worse.
