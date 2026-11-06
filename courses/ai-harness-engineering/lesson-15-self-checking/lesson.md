# Lesson 15: Self-Checking: Look Before You Hand Over

Goal: make your agent check its answer against what it really saw, and fix it before the person reads it.

## Step 1: The file that does not exist
Teacher note: Tell it as a story. Then ask the learner: "Who should check the answer, the same model that wrote it, or something else?" Wait, then explain the ladder of checks.

Say an agent answers: "The retry limit is set in settings.py, line 12." The answer is short and calm. It names a file and a line. The person opens the folder and there is no settings.py. The agent never opened that file. It guessed, and it sounded sure.

A model that wrote an answer is a poor judge of that answer. If you only ask "are you sure?", it will usually say yes. A good check looks at something outside the model's own feeling.

### A ladder of checks
**1. Plain code.** Does the file exist? Do the tests pass? Is the JSON valid? These checks are cheap, fast and certain. Use them first.

**2. A second model call.** A checker with a fresh context reads the answer and the evidence and says if the answer is supported. It can catch more, but it costs money and it can also be wrong. ("Evaluation, Observability, and Debugging" showed how judges can fail.)

**3. A person.** The slowest and the most trusted. Use it for risky actions.

**Check with the cheapest tool that can really find the mistake.**

### Send it back, but with a limit
When a check fails, the agent should not just give up. Send the answer back with the exact problem, and let it fix the answer. But set a limit. An agent that is sent back without a limit can argue forever.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we add self-checking now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Build it
Teacher note: Call get_lesson_code(15). New: src/minihar/verify.py. Changed: src/minihar/loop.py (MAX_FIXES, and the block that calls verify.check when the model gives its final answer). Use get_lesson_code(15, "src/minihar/verify.py") and explain seen_files, check and feedback. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder. Ask the learner to guess what the agent does when it names a file it never saw. Then give the command and wait for what they see.

The new file is `src/minihar/verify.py`, a single file beside `loop.py`, because only the loop uses it. Its check is plain code. It reads the final answer, collects every file name in it, and asks one question: did this file name appear in a tool call or a tool result during this run? If not, the answer names something the agent never saw.

In the loop, when the model gives a final answer, the lead agent's answer goes through `verify.check`. If there are problems and `MAX_FIXES` is not used up, the problems are sent back as a new message, and the loop runs again. After two fixes the answer is handed over as it is, so the agent cannot loop forever. Each failed check is also written to the trace.

Try to make the agent guess:

    python scripts/run.py "Without using any tools, tell me which file in the workspace folder probably handles login."

Look for the line `check failed:` in the output. Then read the final answer. Did the agent look at real files, or remove the claim? (The workspace is a small shop-inventory demo, so there is no login file at all, and the honest answer is that none exists.)

New this lesson:
- `src/minihar/verify.py` (the plain-code check of file names in the final answer)

## Step 3: Break it
Teacher note: One test at a time. The teacher makes each edit. Make sure the learner understands the last test, because it shows the limit of this check.

First, ask your teacher to set `MAX_FIXES = 0` in `src/minihar/loop.py` and run the same question. The check no longer sends anything back. Compare the answers.

Second, ask your teacher to set `MAX_FIXES = 5` in `src/minihar/loop.py` and ask something the agent cannot answer from the files. Count the model calls in the output. More fixes cost more tokens.

Third, ask the agent a question about a file that DOES exist, and watch it say something false about what is inside. For example, ask what a file does while the agent cannot see it. Does this check catch it? It does not. This check finds invented file names. It cannot find a wrong claim about a real file. To catch that, you need a stronger check: a second model call, or a rule written for your goal.

### Before you go on
A check is only as good as what it checks. Say clearly what yours catches and what it misses. Next: what the person sees while the agent works.
