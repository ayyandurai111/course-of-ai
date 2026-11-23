# Lesson 2: What Is a Harness?

Goal: see that an AI agent is a model plus everything built around it, and feel that idea by doing the harness's job by hand.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "The Agent Loop". Its goal, in the lesson's own words, is: "write and understand the loop at the heart of every agent: call the model, run the tool, call again." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: A puzzle
Teacher note: Tell this as a short story. Do not lecture yet. End by asking the learner what they think makes the difference.

Two AI assistants use the same model. You ask both of them to fix the failing tests in your project.

The first one says the bug is in `utils.py`, in a function called `parse_date`, and gives you a neat fix. But your project has no `utils.py`.

The second one lists your files, reads the error, changes one line, runs the tests, and tells you they pass.

Same model. Same words in. Why is one useless and the other useful?

### The answer is around the model
Teacher note: Keep it short. Explain what a model can and cannot do in a few plain sentences, without a special heading for the basics.

A language model reads text and writes text. That is all it does. It has no memory between calls. It cannot see your files. It cannot run anything. It can ask for an action, such as "read this file", but something else has to do the action.

That "something else" is the harness. In one line:

**Agent = model + harness**

The model thinks. The harness does everything else, and in a real agent most of the code is harness code. A harness has six parts, and you will build each one in this course:

1. The agent loop keeps calling the model until the job is done.
2. Tools are the actions the model may ask for.
3. Context is what the model sees on each call. Someone must choose it.
4. Memory is what survives between calls and between sessions.
5. Rules and safety say what the agent may do, and where.
6. Testing tells you if the agent works, and why it fails when it does not.

### Before the test
Teacher note: Ask this one question and wait: "The model cannot see your files. When an agent says "I read main.py", who really opened the file?" A good answer: The harness, meaning the program around the model. The model only asked for it. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for a small test." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Guess first, then run
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(2) once). New: src/minihar/llm.py, scripts/ask.py and the sample folder workspace/ (the settings in src/minihar/config.py get one new line, WORKSPACE). Copy them into my-harness. Explain the workspace in your own words using the section below. Ask the learner to GUESS before they run anything: what will the model say the first time, and what will change the second time? Wait for the guess. Then give them the command. Remind them the API key lives in `.env`, never in the code. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The program `scripts/ask.py` asks the same question twice: "How many Python files are in the workspace folder?" The second time, it adds the list of files to the prompt.

Run this in `my-harness` (your virtual environment from the first lesson must be switched on):

    python scripts/ask.py

The program talks to NVIDIA's free models through the address `https://integrate.api.nvidia.com/v1`. The address, your key and the model name are all read from `src/minihar/config.py`, and the one function that talks to the model lives in `src/minihar/llm.py`. Many companies copy the way the `openai` package talks to a model, and NVIDIA does too, so one small package works for all of them.

The default model is Mistral Large 4 (`mistralai/mistral-large-4-1t-a52b`). It can call tools, which the next lessons need. It also reads pictures. This model thinks before it answers only when the request asks it to, and our code does not ask, so answers come fast. Its page is here: https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b

Model names change over time. If the default name does not work, open build.nvidia.com, pick a model that can call tools (the lessons after this one need that), and set the MODEL variable to its name (in `.env`, or in `src/minihar/config.py`).

The first answer will be a guess, or the model will say it cannot see your folder. The second answer should be right: the workspace holds 3 Python files (`helpers.py`, `inventory.py` and `main.py`). Results can differ a little from run to run.

### A folder for the agent to look at
The question is about a folder, so the agent needs a folder to look at. Your teacher makes one, called `workspace/`, and puts a few small sample files in it: three short Python files of different lengths, a notes file, a text file and a sub-folder with one more file. It is a small stock list for an imaginary shop. If you like, you can later put your own files in it.

Why a separate folder? The agent should never work inside its own source code. Your project folder holds the code that runs the agent, and an agent that can read and change its own code can break itself, and can leak files that have nothing to do with its job. Real projects do it this way too: the agent gets one folder to work in, and the settings say which one. The setting is `WORKSPACE` in `src/minihar/config.py`. It is `workspace/` unless you set `MINIHAR_WORKSPACE` to another folder.

### Where the files go
Teacher note: Show the new tree after you have created everything.

Two things are new in your project, and each sits where its job says:

    my-harness/
      src/minihar/llm.py       the one place that talks to the model
      scripts/ask.py           the command you run
      workspace/               the folder the agent looks at (sample files)

New this lesson:
- `src/minihar/llm.py` (code that other files import: it talks to the model)
- `scripts/ask.py` (a command you run)
- `workspace/` (the sample folder the agent works in, never its own code)

### You were the harness
Teacher note: Ask what changed between the two calls. Let the learner answer before you explain.

The model did not become smarter between the two calls. You changed one thing: you showed it your files. You ran the listing and pasted the result in. You were the harness.

That is the whole idea. Every part of a harness does something you could do by hand: look, copy, paste, decide what to show, decide when to stop. The harness does it automatically, many times, without you watching.

The hard part is not the code. The hard part is the choices. What should the model see? Which actions may it take? When should it stop? What should it forget? Those choices make one assistant useful and another one useless.

Small task: just tell your teacher one thing you do by hand when you ask a model for help, such as running a test and pasting the error. Your teacher writes `example.md` (in the project folder, next to `pyproject.toml`) with a few more like it. You will use that list in the next lessons. Each item becomes a tool, or a part of the loop.

## Step 3: Why it matters, and when to skip it
Teacher note: Explain this in your own words, in short pieces. Then ask: "Think of one job from your own goal. Would you build a full agent for it, or is one good model call enough? Why?" Wait for the answer, and tell the learner honestly that "one good call" is a fine answer.

The same model can give very different results in different harnesses. A coding agent needs file tools and strict rules about what it may delete. A browser agent needs a way to turn a messy page into text, and protection from bad content on the web. A chat assistant that lasts for weeks needs memory. You may never train a model, but you can build a good harness, and that is where much of the real work with agents happens today.

A note on names. You will see "prompt engineering", "context engineering" and "harness engineering". They fit inside each other. The prompt is the instruction. The context is everything the model sees. The harness is the whole system. In this course, "harness" always means the whole system around the model.

Do not build a harness by default. Every tool and loop is code you must write, test and keep working, and an agent can call the model many times for one task, which costs time and money. An agent that can act can also act wrongly: a model that can delete files can delete the wrong file. For many jobs, such as summarizing, translating or sorting messages, one good model call is enough. Start simple, and add a part only when a real failure shows you need it.

### Before you go on
The model is one part of an agent, and often not the biggest part. The harness decides what it sees, what it can do, and when it stops. In the experiment you played that role by hand.

In the next lesson, "The Agent Loop", you stop doing it by hand. You will write the agent loop, so a program can ask the model, run the action, show the result, and repeat until the job is done.
