# Lesson 15: Self-Checking: Look Before You Hand Over

Goal: make your agent check its answer against what it really saw, and fix it before the person reads it.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Streaming: Show Progress While It Works". Its goal, in the lesson's own words, is: "show the agent's answer word by word while it is written, and put split-up tool calls back together." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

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

### Before the checks
Teacher note: Ask this one question and wait: "Why is "Are you sure?" a weak check, and what is a cheaper, stronger check when the answer names a file?" A good answer: The model that wrote the answer will usually say yes. Plain code can check that the file exists. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(15) once). New: src/minihar/verify.py. Changed: src/minihar/loop.py (MAX_FIXES, and the block that calls verify.check when the model gives its final answer). Read the learner's own src/minihar/verify.py from their project folder with your own file tools (never call get_code once per file) and explain seen_files, check and feedback. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder. Ask the learner to guess what the agent does when it names a file it never saw. Then give the command and wait for what they see.

The new file is `src/minihar/verify.py`, a single file beside `loop.py`, because only the loop uses it. Its check is plain code. It reads the final answer, collects every file name in it, and asks one question: did this file name appear in a tool call or a tool result during this run? If not, the answer names something the agent never saw.

In the loop, when the model gives a final answer, the lead agent's answer goes through `verify.check`. If there are problems and `MAX_FIXES` is not used up, the problems are sent back as a new message, and the loop runs again. After two fixes the answer is handed over as it is, so the agent cannot loop forever. Each failed check is also written to the trace.

Try to make the agent guess:

    python scripts/run.py "Without using any tools, tell me which file in the workspace folder probably handles login."

Look for the line `check failed:` in the output. Then read the final answer. Did the agent look at real files, or remove the claim? (The workspace is a small shop-inventory demo, so there is no login file at all, and the honest answer is that none exists.)

New this lesson:
- `src/minihar/verify.py` (the plain-code check of file names in the final answer)

## Step 3: Break it
Teacher note: One test at a time. The teacher makes each edit. Make sure the learner understands the last test, because it shows the limit of this check. Ask what they expect before each test and wait. Before the last test ask: "Will this check catch a false claim about a real file?"

First, ask your teacher to set `MAX_FIXES = 0` in `src/minihar/loop.py` and run the same question. The check no longer sends anything back. Compare the answers.

Second, ask your teacher to set `MAX_FIXES = 5` in `src/minihar/loop.py` and ask something the agent cannot answer from the files. Count the model calls in the output. More fixes cost more tokens.

Third, ask the agent a question about a file that DOES exist, and watch it say something false about what is inside. For example, ask what a file does while the agent cannot see it. Does this check catch it? It does not. This check finds invented file names. It cannot find a wrong claim about a real file. To catch that, you need a stronger check: a second model call, or a rule written for your goal.

### Before you go on
A check is only as good as what it checks. Say clearly what yours catches and what it misses. Next: what the person sees while the agent works.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What would a wrong answer from your agent look like, and which plain-code check could catch it?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
