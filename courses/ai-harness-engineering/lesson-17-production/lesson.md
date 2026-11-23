# Lesson 17: Production, Deployment, and the Future

Goal: make the agent safe to run for other people while you are not watching, and look at where this field is going.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: this is the last lesson of the course. Before you call ship_and_next, say honestly in two or three sentences what the learner has built and learned across the course. Do not invent a next lesson.

## Step 1: It works on my laptop
Teacher note: Tell the story. Ask the learner which of the four problems they think is the most dangerous.

Say a developer's agent works well on her laptop. She puts it on a server so her team can use it. In the first week, four things happen. Two people start long jobs at the same time, and the provider starts refusing some requests because there are too many. One job crashes at step thirty and loses all its work. A retry sends the same message to a customer twice. And the bill comes in at ten times what she planned.

None of these is a model problem. Her harness was built for one person at a keyboard, and now nobody is watching.

### Five things change, and failures are normal
Five things change when nobody is watching. Failures become normal, because networks drop and providers get busy. Jobs get long, so they must survive a crash. Many people use the agent at once. Costs add up, and nobody notices until the bill arrives. And there is no person to click "allow", so the safety rules from "Safety and Sandboxing" must work alone.

When your agent runs a long time, some model calls will fail. Most failures are temporary, and the `openai` package we use already helps: by default it retries connection errors, rate limits and server errors twice, waits longer each time, and respects the `retry-after` header when the server sends one.

Two kinds of error look alike but need different handling. A **429** means your account hit a limit (in Python, `openai.RateLimitError`). On the free NVIDIA models you will meet this one, because the limit is low (about 40 calls a minute at the time of writing). A **5xx** error, such as 500, 502 or 503, means the provider has a problem or is busy for everyone (`openai.InternalServerError`, used for any status 500 or above). For a 429, wait for the time the server gives you. For a 5xx, back off and try again later. If a 429 has no retry-after and keeps coming, stop retrying and tell someone.

Retries have three traps. They multiply: if your own code also retries, you get the SDK's tries times yours. They add up in time: a sixty-second timeout and four retries can keep a user waiting for minutes. And they can repeat actions: if a request times out after the server did the work, a retry does it twice. That is how the customer got two messages. The fix is to make your tools **safe to repeat**, meaning the same call twice has the same effect as once. Reading a file is safe to repeat. "Send a message" is not, unless you give it a unique key and check the key first.

### Crashes, cost, many users, and change
**Long jobs must survive a crash.** A job of fifty steps will sometimes die at step thirty. If the messages list lives only in memory, all thirty steps are lost and you pay for them again. The answer is a **checkpoint**: after every step, save the messages list to a file. If the job stops, start it again with the same id, load the file, and continue. Write the new file in one move so a crash mid-write cannot leave half a file. Note that a crash can happen after a tool ran but before the checkpoint was saved, so the tool may run again after the restart. Checkpoints give "at least once", not "exactly once", which is another reason to make tools safe to repeat.

**Cost is a design choice.** Give every run a budget and stop it when it has read too many tokens. Use the cheapest setup that works: caching ("Context Engineering"), and a smaller model for simple steps such as helper tasks. If your provider has a batch service, send work that can wait to it. Some providers process such requests later at a lower price, which suits offline test runs like the "Evaluation" lesson's. With a free tier the price is zero, but a budget still matters: a run that makes too many calls hits the rate limit and slows down every other job.

**Many users at once.** You need a queue, so a burst of work does not turn into a burst of failed requests; a limit on how many jobs run at once, to stay under rate limits; and separation: each user's files, notes and traces kept apart. A shared notes file ("Memory and State") that mixes two users' information is a privacy failure, and a path fence ("Safety and Sandboxing") that lets one user read another's folder is a security failure.

**Show people what is happening.** A user who stares at a blank screen for two minutes will think the agent is broken. Show progress (you built that in "Streaming"), let people cancel, and explain approvals in plain words, not raw JSON. Keep the trace from "Evaluation".

**Models and prompts will change.** Providers retire models, and the notice they give is different from one provider to the next, so read the policy of yours. Do not assume a free model will stay for ever. After the retirement date, requests to that model fail. A model name is either a dated snapshot (one exact model, eventually retired) or a rolling alias (moves to the newest version and can change your agent's behavior with no change in your code). Treat the model like any dependency: keep its name in configuration, write the retirement date in your calendar, run your test suite on every new model, try your prompt without old workarounds, and roll out to a small share of runs first with a way back.

Finally, watch four numbers for every run: cost, steps, errors and time. Read a few traces every week, even when everything seems fine, and turn every failure into a new test task.

### Before production
Teacher note: Ask this one question and wait: "Your agent retries a failed step and sends the same email twice. Which habit from this lesson would stop that?" A good answer: Make every tool safe to repeat, or check a unique key first. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(17) once). The code you get already has hooks, self-checking and streaming from the three lessons before; this lesson adds the production parts. Explain in order: (1) client settings (max_retries, timeout), (2) checkpoints and the per-run token budget (save_checkpoint, load_checkpoint, clear_checkpoint, spent vs the global TOKENS counter: a global counter would add up several runs at once and stop the wrong one), (3) src/minihar/worker.py, which runs job files from var/jobs/ with a limit of 2 at once, and the thin command scripts/worker.py. New files: src/minihar/checkpoint.py, src/minihar/worker.py, scripts/worker.py, Dockerfile, .dockerignore, README.md. Changed: src/minihar/llm.py (retries and timeout), src/minihar/config.py (RUNS_DIR, JOBS_DIR, RESULTS_DIR) and src/minihar/loop.py (run_once with a run id, TOKEN_BUDGET). Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder. At the end, show the finished tree. Explain that a job with no result file is unfinished, so running the worker again resumes it. A rate-limit or overload leaves no result file, so it waits for the next run. Ask the learner to guess what happens if they press Ctrl+C in the middle of a job. Create the two job files for the learner (never ask them to make folders or files by hand).

The production parts need three new files, and each has one reason:

- `src/minihar/checkpoint.py` saves and loads the messages list for one run id, so a crashed job can continue. It is only about files on disk, so it does not belong in the loop.
- `src/minihar/worker.py` is the code that reads the job files, runs up to two at once and writes a result file for each.
- `scripts/worker.py` is the thin command you type. Like every file in `scripts/`, it only calls the package.

Three more files are not Python. `Dockerfile` describes how to put the project into a container on a server, and `.dockerignore` keeps your `.env` key and `.venv` out of that container. `README.md` tells the next person how to set the project up and run it. The new settings (`RUNS_DIR`, `JOBS_DIR`, `RESULTS_DIR`) sit in `src/minihar/config.py` and all point inside `var/`, because jobs, results and checkpoints are things the program makes, not code.

Your teacher creates two job files in `var/jobs/`:

    {"id": "job-1", "goal": "How many Python files are in the workspace folder?"}
    {"id": "job-2", "goal": "What does inventory.py do? Answer in three lines."}

Then run the worker from the project folder:

    python scripts/worker.py

Look in `var/results/` for the answers, and in `var/trace.jsonl` for the trace of the runs. For the sample workspace the first answer should say 3 Python files (`helpers.py`, `inventory.py` and `main.py`), and the second should describe the `Inventory` class that keeps stock and prices. While a job runs, its checkpoint lives in `var/runs/` and is removed when the job finishes.

### Break it
First, stop the worker in the middle of a job. Start it with a task that needs several steps, press Ctrl+C after a step or two, and start it again. Look at `var/runs/`: is the checkpoint there? Does the job continue, or start from step one?

Second, ask your teacher to set `TOKEN_BUDGET = 500` in `src/minihar/loop.py` and run a job. See what the result says and what is left on disk. Then raise the budget and run the same job id again.

Third, set the `MODEL` variable (in `.env`, or in your shell) to a name that does not exist and run a job. It should end as `failed` with a clear message, and not retry forever. Why is it right to retry a 5xx error but not an unknown model?

### Run it on a server
Teacher note: Do not build or run Docker unless the learner has it installed. Explain the Dockerfile line by line in simple words, and say that this step is optional.

The `Dockerfile` copies the project into a small Linux image, installs the packages, and starts the worker. It copies `pyproject.toml`, `requirements.txt` and `src` first and installs them, so Docker can reuse that slow step when only your code changes. `var/` is a volume, so jobs, results and checkpoints stay when the container restarts. Your key is passed at run time and is never baked into the image:

    docker build -t my-harness .
    docker run --rm --env-file .env -v "$PWD/var:/app/var" my-harness

If you do not use Docker, skip this. The worker runs the same way with `python scripts/worker.py`.

## Step 3: Before you ship
Teacher note: Go through the list with the learner in your own words. Then ask: "Which two items does your own agent fail today?" Wait for the answer. Say that these two are the learner's to-do list. This is the closing question for the course, so after it, call ship_and_next.

Use this list before you let other people use an agent:

1. Every tool is safe to repeat, or checks a unique key first.
2. Every run has a step limit, a token budget and a timeout.
3. Retries are set in one place, and you know the worst-case waiting time.
4. Long jobs save checkpoints and can resume.
5. Each user's files and notes are kept apart.
6. Risky actions are denied, or approved by a person who can see what they are approving.
7. Every run leaves a trace, and someone reads a few traces every week.
8. Your tests run before every change to a prompt, a tool, a skill or a model, and the model's retirement date is in your calendar.
9. Only skills that a person has read and approved are loaded, and a changed skill is not trusted until it is approved again.
10. Rules that must always hold are hooks, not lines in the prompt, and answers are checked before they are handed over.

### Where this is going
Nobody knows exactly, and anyone who says they do is guessing. But a few directions are clear enough to plan for.

Standards are moving to neutral homes. In December 2025 the Linux Foundation formed the Agentic AI Foundation, and Anthropic's MCP, Block's goose and OpenAI's AGENTS.md were given to it. That is a good sign that the plugs from "MCP" will last, even though the details will keep changing.

Models will keep improving, and that will change your harness. Anthropic's engineers have pointed out that a harness encodes beliefs about what the model cannot do on its own, and those beliefs go out of date. So expect to delete code, not only add it. Revisit your prompts, helpers and checks each time you move to a new model and ask whether each is still needed. Your tests from "Evaluation" make that safe.

And the hard parts will stay hard. Deciding what the model should see, what it may do, and how you know it worked are design problems, and no model release removes them. The lethal trifecta from "Safety and Sandboxing" will still be true next year.

### Your finished project
This is the whole project. Every folder arrived in the lesson where it was first needed, and your teacher made all of them:

    my-harness/
      .env.example  .gitignore  pyproject.toml  requirements.txt  Dockerfile  .dockerignore  README.md
      src/minihar/
        config.py                      Lesson 1: settings and paths
        llm.py                         Lesson 2: the model client
        loop.py                        Lesson 3: the agent loop
        tools/                         Lesson 4: file tools
        mcp/server.py                  Lesson 5: the tool server
        context.py                     Lesson 6: trimming
        prompts.py                     Lesson 7: the prompt loader
        memory.py                      Lesson 8: notes
        orchestration/                 Lesson 9: helper agents
        safety/                        Lesson 10: fence, gate, untrusted text
        observability/  evals/         Lesson 11: trace and tests
        skills/                        Lessons 12-13: loader and lock
        hooks.py                       Lesson 14
        verify.py                      Lesson 15
        streaming.py                   Lesson 16
        checkpoint.py  worker.py       Lesson 17
      scripts/    the commands you type (check_setup, ask, run, make_evals, run_evals, skills, worker)
      workspace/  the files the agent works on
      prompts/  skills/  evals/  tests/
      var/        notes, traces, jobs, results, checkpoints (not in git)

You started with a model that could only read and write text. Now you have an agent with a loop, good tools, a way to connect to servers, a managed context, a clear prompt, a memory, helpers, a fence, tests, a trace, skills that only a person can approve, and rules that always run, an answer check, a live stream, and a worker that survives a crash. That is a complete small harness, and you built every part of it.

If your agent must search a large pile of documents, the RAG Systems course builds that skill step by step.

The best next step is to build your own agent for a job that matters to you. Start with the simplest thing that works, add a part only when a real failure shows you need it, measure before and after, and read your traces. They will teach you more than any course.
