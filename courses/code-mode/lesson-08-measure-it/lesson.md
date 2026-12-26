# Lesson 8: Measure It and Know When to Skip It

Goal: Measure Code Mode against normal tool calls on your own tasks, and choose the right mode on purpose.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: this is the last lesson of the course. Before you call ship_and_next, say honestly in two or three sentences what the learner has built and learned across the course. Do not invent a next lesson.

## Step 1: Prove it, then choose
Teacher note: Tell the story, then the measures, then the decision guide. Be balanced: Code Mode is a tool, not a religion. End with the question note.

A team reads that Code Mode saves many tokens. They switch every agent to it. A month later they find that two small agents, with two tools each, got slower and harder to debug, and one task started to fail in a way nobody had seen before. The idea was good. The team never measured.

### What to measure
For each task, in each mode, record:
- **Correct?** Compare with an answer worked out by plain code. This is the most important column.
- **Model rounds and tool calls.**
- **Tokens sent and tokens written.**
- **Seconds.**

### Run it more than once
A model does not take the same path every time. One run is a story, not a result. Run each task a few times, and look at the average and at the worst case.

### Read the traces
When a Code Mode run goes wrong, the answer is in the code the model wrote. So the agent saves every piece of code and what it printed, in a file for each run. Reading ten traces teaches you more than reading one average.

### When to choose which
- **Normal tool calls** fit best when there are few tools, each question needs one or two calls, results are small, and you want the simplest thing that can work.
- **Code Mode** fits best when a job needs loops, many steps that depend on each other, big results to filter, or a long list of tools.
- **A mix** is common: a simple rule picks the mode. The rule in this lesson is only a starting point: few tools means direct calls, many tools means code. Your measurements should replace it.

### What Code Mode costs you
It adds a sandbox to keep safe, a gate for changes, and code you did not write, which you must be able to read when it fails. Those are real costs. Pay them when the savings are real.

### Other places to learn more
Some model providers now offer a built-in version, where the model writes code that calls your tools inside a code-execution tool. Claude's API calls this programmatic tool calling. Cloudflare has a Code Mode package for its agents, which at the time of writing calls itself experimental. A research paper called CodeAct reported up to 20% higher success for code actions than for JSON tool calls, but results depend on the task and the model. Read the current documentation before you build on any of them, because the details change.

### Before the code
Teacher note: Ask this one question and wait: "An agent has 2 tools, and each question needs one call. Would you move it to Code Mode? Why or why not?" A good answer: Probably not. Normal calls are simpler, and Code Mode pays off for loops, big results and many tools. A good answer may also say "measure first". If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: The benchmark
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(8) once). New files: src/codemode/agent.py, report.py, scripts/benchmark.py, scripts/ask.py, tests/test_report.py and tests/test_loops.py. Changed: direct_loop.py (it takes any registry) and code_mode.py (it can keep a trace). Keep the learner's own pretend world: the three tasks in tasks.py are theirs. Point at: `choose_mode` (the starting rule), `is_correct` in tasks.py, and the `trace` list. Run one command at a time and wait for the learner's report: `python -m unittest discover -s tests` (all offline, they use a fake model), then `python scripts/benchmark.py` (real model calls, a few minutes; it may hit the rate limit, in which case they wait a minute and run again). When the table appears, read it together, row by row: which mode was right, which sent fewer tokens, which was faster. Never claim a winner before the learner reads out the numbers, and say clearly that one run is a small sample.

Your teacher builds the last parts: a front door that chooses the mode, a benchmark, and a report.

### What the code adds
- `agent.py` has `run(goal, mode)` with the modes `direct`, `code` and `auto`, and `choose_mode`, the starting rule.
- `report.py` prints a table of all runs and a summary for each mode, and saves `results.csv`.
- `scripts/benchmark.py` runs every task in both modes with the same fourteen tools, checks each answer, and saves the code of every Code Mode run in the `traces` folder.
- `scripts/ask.py` asks your own question in the mode you choose, or lets the rule choose.
- `tests/test_loops.py` tests both loops with a **fake model** that gives scripted answers. The model is the one part you cannot control, so a good harness test replaces it.

Run these in `my-codemode`, one at a time:

    python -m unittest discover -s tests

All tests run without a key and without internet.

    python scripts/benchmark.py

It takes a few minutes. At the end it prints a table, one line for each run, and a summary for each mode.

    python scripts/ask.py "How many orders are pending?"

## Step 3: Break it
Teacher note: One experiment at a time. Put the code back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, run `python scripts/benchmark.py 3`. Each task now runs three times in each mode. Did any mode give a wrong answer in one run and a right answer in another?

Second, open a file in the `traces` folder and read the code the model wrote. Did it look things up first? Did it print only a few lines?

Third, ask your teacher to add a fourth task of your own to `tasks.py`, with the right answer worked out by code, and run the benchmark again. Now the measurement is about your job, not ours.

### Before you go on
You built a Code Mode agent from nothing: an agent with one tool that runs code, a sandbox with limits, a registry that makes the manual and also works with MCP, tool lookup, trimmed results, a gate with approvals, and a benchmark. What to do next is not more code. It is to point it at your own tools, run the benchmark on your own questions, and let the numbers tell you where Code Mode helps. When you move to real tools, replace the learning sandbox with a container or a service built for untrusted code, give the agent the fewest write tools it needs, and keep the gate.
