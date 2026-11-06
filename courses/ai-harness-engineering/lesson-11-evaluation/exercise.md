# Your turn: Evaluation, Observability, and Debugging

Some checks are hard to write as code, such as "is this answer clear and polite?". Ask your teacher to add a check type `judged_ok` to `src/minihar/evals/runner.py`. It asks a model to read an answer and a short rubric, and to reply with PASS, FAIL or UNKNOWN. Only PASS counts as a pass. Allowing UNKNOWN stops the judge from guessing.

Then check the judge against yourself: read ten answers and grade them by hand (pass or fail). Ask your teacher to run the judge on the same ten. How often do you agree? If you disagree, who is right?

Your agent can now: be tested with repeatable tasks, leave a trace of every step, and be judged by code, by a model and by you.
