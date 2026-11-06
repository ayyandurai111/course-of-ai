# Your turn: Lesson 26

Ask your teacher to switch `my-rag` to incremental ingest and run it once on your documents.

Check: edit one sentence in one file, run `python scripts/ingest.py`, then ask a question about that sentence. Expected: only that file is listed as changed, and the answer shows the new sentence, not the old one.

Think: what would happen if old chunks were not deleted before the new ones were added?

A good result: a second run with no changes lists nothing as changed.

Your agent can now: keep its index in step with your folder, re-processing only what changed.
