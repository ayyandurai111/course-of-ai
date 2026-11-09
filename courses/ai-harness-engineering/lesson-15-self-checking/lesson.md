# Lesson 15: Self-Checking: Look Before You Hand Over

Goal: make your agent check its answer against what it really saw, and fix it before the person reads it.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Streaming: Show Progress While It Works". Its goal, in the lesson's own words, is: "show the agent's answer word by word while it is written, and put split-up tool calls back together." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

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
Teacher note: Ask this one question and wait: "Why is "Are you sure?" a weak check, and what is a cheaper, stronger check when the answer names a file?" A good answer: The model that wrote the answer will usually say yes. Plain code can check that the file exists. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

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
Teacher note: One test at a time. The teacher makes each edit. Make sure the learner understands the last test, because it shows the limit of this check. Ask what they expect before each test and wait. Before the last test ask: "Will this check catch a false claim about a real file?"

First, ask your teacher to set `MAX_FIXES = 0` in `src/minihar/loop.py` and run the same question. The check no longer sends anything back. Compare the answers.

Second, ask your teacher to set `MAX_FIXES = 5` in `src/minihar/loop.py` and ask something the agent cannot answer from the files. Count the model calls in the output. More fixes cost more tokens.

Third, ask the agent a question about a file that DOES exist, and watch it say something false about what is inside. For example, ask what a file does while the agent cannot see it. Does this check catch it? It does not. This check finds invented file names. It cannot find a wrong claim about a real file. To catch that, you need a stronger check: a second model call, or a rule written for your goal.

### Before you go on
A check is only as good as what it checks. Say clearly what yours catches and what it misses. Next: what the person sees while the agent works.

Teacher note: Before you call save_progress, ask this one question and wait: "What would a wrong answer from your agent look like, and which plain-code check could catch it?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
