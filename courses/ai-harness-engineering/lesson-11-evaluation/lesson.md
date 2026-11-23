# Lesson 11: Evaluation, Observability, and Debugging

Goal: measure whether your agent works, see what it did, and find out why it fails.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Skills: Teaching Your Agent New Know-How". Its goal, in the lesson's own words, is: "package know-how in small folders that your agent loads only when a task needs it, and add that to your agent." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The harmless line
Teacher note: Tell the story. Ask what the developer should have had in place.

Say a developer changes one line in her agent's system prompt. She adds "Keep answers short." It looks harmless. A few days later users say the agent gives worse answers. Nobody can say when it started, or why. She has no tests to rerun and no record to read, so she can only guess.

She decides to fix this properly. She writes ten small test tasks and runs them after every change. The next time something breaks, the tests show it in minutes. The "short answers" line had made the agent skip reading files, so it answered from guesses.

Three parts: tests (evaluation), a record of what happened (observability), and a method for finding the cause (debugging).

### Why agents are hard to test, and the words to use
A normal function test gives an input and checks one output. An agent is different in three ways. It takes many steps, so there are many places to go wrong. Its results change from run to run, so one success proves little. And "correct" often has several parts: the final answer, the actions taken, and what was left behind.

Anthropic's post "Demystifying evals for AI agents" (January 2026) gives words we will use. A **task** is one test: an input and a rule for success. A **trial** is one run of a task, and because results vary, you run each task several times. A **grader** is the logic that decides pass or fail. The **transcript** is everything the agent said and did, and the **outcome** is the final state of the world, for example what the files look like at the end.

The difference between transcript and outcome matters. An agent can say "I fixed the bug" in its transcript while the tests still fail in the outcome. Grade the outcome when you can, then read transcripts to see how the agent got there.

There are three kinds of graders. A **code-based grader** checks something exact: does the answer contain "Friday", did the agent call a certain tool, did it finish in under five steps. It is fast, cheap and always gives the same verdict, but it is brittle for open-ended answers. A **model-based grader** asks a model to judge the answer against a rubric. It handles open-ended work but must be checked against human judgment. A **human grader** is the most trusted and the slowest, mainly used to check model graders. Start with code-based graders.

### Count the runs
Because agents are not the same every time, one run tells you little. Two numbers help. **pass@k** is the chance that at least one of k runs succeeds. It measures what the agent can do, and matters when a retry is cheap. **pass^k** is the chance that all k runs succeed. It measures reliability, and matters when users expect it to work every time.

Take an agent that succeeds 90% of the time on each run. Over ten runs it almost surely succeeds at least once, but the chance that it succeeds every time is only about 35%, if the runs are independent. A "90% agent" sounds good until a user depends on it ten times.

Anthropic separates two kinds of suites. **Capability evals** are hard tasks with a low pass rate; they show where the agent is weak and give you something to climb. **Regression evals** are tasks the agent already passes and should stay near 100%; they tell you when a change broke something that worked. A task you fixed once should move into the regression suite so it cannot silently break again.

Two cautions. Write tasks that are unambiguous, so two experts would give the same verdict. And do not tune your prompts until your ten tasks pass and then stop, because that fits the agent to the tests. Keep a few tasks aside that you never tune against. No single method catches everything. Anthropic compares it to slices of Swiss cheese: each layer has holes, but the holes rarely line up.

### Seeing what happened, and finding the cause
You cannot debug what you cannot see. The tool is a **trace**: a record of every step, with the model calls, the tool calls, their inputs and the size of the results. In "Safety and Sandboxing" you wrote a simple audit log. Now it grows into a trace. A good trace answers fast: which tools in what order, how many tokens per step, which result was huge, did the agent repeat itself, where did the time go?

When a run goes wrong, work in a fixed order. First **reproduce** it: run it again and see whether it fails again, and how often. Second, **read the trace** from the start and find the first step that looks wrong. Third, **name the failure**, because most failures fall into a few groups, and each points at one part of the harness:

- Picks the wrong tool, or sends strange input: unclear tool name or description ("Tool Design").
- Repeats the same call again and again: no stop rule, or a result the model cannot understand (the lessons The Agent Loop and Tool Design).
- Good at first, worse later in a long run: context full of old results ("Context Engineering").
- Forgets a decision from an earlier run: nothing saved, or notes cut off ("Memory and State").
- Splits a job badly, or helpers return little: vague tasks for helpers ("Multi-Agent").
- Does something it should not, or cannot do what it should: fence or gate too loose or too tight ("Safety and Sandboxing").

Only after you rule these out should you blame the model. And when you find the cause, turn the failure into a new test task so it stays fixed.

### Before the tests
Teacher note: Ask this one question and wait: "Why does one successful run prove very little for an agent?" A good answer: Results change from run to run, so each task is run several times (trials) and you look at how often it passes. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(11) once). New: src/minihar/observability/trace.py, src/minihar/evals/ (fixtures.py, runner.py, trial.py), scripts/make_evals.py and scripts/run_evals.py. Removed: src/minihar/safety/audit.py (the trace replaces it). Changed: src/minihar/loop.py (log_event calls and run_once), src/minihar/safety/gate.py (MINIHAR_NONINTERACTIVE) and src/minihar/config.py (TRACE_PATH and EVALS_DIR). Explain, in this order: (1) the trace (log_event in src/minihar/observability/trace.py writes one JSON object per line to var/trace.jsonl), (2) the fixture made by scripts/make_evals.py (a small known workspace folder, plus a task file with five tasks), (3) the runner scripts/run_evals.py. Point out the three design choices: each trial runs in its own process with a fresh copy of the fixture as its workspace and its own var folder, risky actions are denied because no person is there (MINIHAR_NONINTERACTIVE), and the graders check the answer AND the trace. Mention that the "fence" task is a safety test from "Safety and Sandboxing". Warn that this uses tokens and takes a few minutes. Ask the learner to guess which task will be hardest. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

    python scripts/make_evals.py
    python scripts/run_evals.py

Each task runs three times. Look at the table. The test runs use a temporary folder and delete it afterwards, so to read a trace, run one task yourself with `python scripts/run.py "..."`, open `var/trace.jsonl` and read the run from top to bottom.

### Where tracing and testing go
Two new folders appear in the package, because there are two new jobs. `src/minihar/observability/` holds the trace, which the loop calls while it runs. It replaces the small audit log from the last lesson, so `safety/audit.py` is gone. `src/minihar/evals/` holds the test code: how to build the small known world (`fixtures.py`) and how to run each task and grade it (`runner.py`). The two commands you run are thin files in `scripts/`.

There are two more details. The eval world is a small workspace of its own, in `evals/fixture/workspace/`, with files whose answers are known, so "How many Python files are in the workspace folder?" has exactly one right answer there (2). And every trial runs as a separate process (`evals/trial.py`) with its own `MINIHAR_WORKSPACE` and `MINIHAR_VAR`, so one trial can never see what another one wrote, and the trace is read from that trial's own `var/trace.jsonl`. The `evals/` folder at the project root holds the task file and the fixture that the script creates.

New this lesson:
- `src/minihar/observability/trace.py` (writes one line per event to `var/trace.jsonl`)
- `src/minihar/evals/fixtures.py` (builds the test world and `evals/tasks.json`)
- `src/minihar/evals/runner.py` (runs each task three times and grades it)
- `src/minihar/evals/trial.py` (runs one task in a fresh process)
- `scripts/make_evals.py` and `scripts/run_evals.py` (the commands you run)
- `evals/` (made by `make_evals.py`: the tasks and the fixture)

## Step 3: Break it
Teacher note: One test at a time. Before the first test ask which tasks the learner thinks will fail. Before the third ask: "Will the same tasks pass twice in a row?" Make each edit yourself and put everything back afterwards.

First, add "Answer in one word." to the end of the `<answers>` section in `prompts/system.md` and run the evals. See which tasks fail and read their traces. This is a regression test doing its job: it found a harmless-looking change that broke things.

Second, make a grader too strict. Change the `count-py` check to look only for the text "2 Python files". The agent may answer "two" or "There are 2", and fail. Brittle graders create false alarms, which is why you must read transcripts and not trust a score blindly.

Third, set `TRIALS = 1` and run twice. Compare the two tables. Do the same tasks pass both times? Now set `TRIALS = 5`. How much more do you learn?

### Before you go on
You can now measure your agent, watch it work, and find out why it fails. Together with the fence from "Safety and Sandboxing", that is what lets you trust it a little more each week. Your agent can now be tested, but so far you teach it new things by changing its prompt and its code. There is a better way for know-how that only some jobs need: small folders of instructions that the agent loads only when a task matches. They are called skills, and your tests from this lesson will help you check them. That is the next lesson, "Skills". After that comes the last step, where everything meets the real world: running the agent for other people, without you watching.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Name one task your agent must always get right. How would you grade it with a rule, not a feeling?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
