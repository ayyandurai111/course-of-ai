# Lesson 1: Introduction

Goal: Know what an agent is, why it matters and how this course works. Then get your computer ready and tell your teacher what agent you want to build.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "What Is a Harness?". Its goal, in the lesson's own words, is: "see that an AI agent is a model plus everything built around it, and feel that idea by doing the harness's job by hand." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: What an agent is, why it matters, and what you will build
Teacher note: Your FIRST message to the learner is the most important message of the whole course, so make it complete, warm and beautifully organised: ONE full reply, with no stop in the middle and no question to wait for before the end. Do not mention tools, courses lists or loading anything (no "let me check"). Write it in the language the learner writes in. Use this order, with a small heading for each part, short paragraphs, and bold for each key term: (1) the course name as a big heading, then one warm welcome line that says the name, and one line on what the learner will have at the end; (2) the hook, "Have you ever used an AI chat that sounded very smart, but could not actually do your task?", written as a line you say yourself (say it as a statement to set the scene, not as a question for the learner to answer), then the Downloads-folder story told in your own words like a story, then YOU say what was missing in one sentence (same model, different problem: the first could do nothing, the second could do too much). Do NOT offer a menu of agent types; (3) what an agent is, with the formula Agent = model + harness and a clear everyday comparison; (4) why it matters (two or three real uses, then the honest part, no salaries or numbers); (5) who the course is for, in your own words; (6) what they will build and the six stages, one line each (do not list all the lessons); (7) how each lesson works. Teach all of this content completely and in detail, leave nothing out, with no set length. Do not mention code, keys or setup yet. End the reply with one warm line saying that the next thing is a quick check, and invite them to tell you when they are ready or to ask anything. Then STOP: the check question comes after they reply (from ask_question). Apart from that check question, do not ask more questions until Step 3.

**Have you ever used an AI chat that sounded very smart, but could not actually do your task?**

Here is a small example. A developer asks an assistant: "Tidy my Downloads folder." The assistant writes a beautiful plan. But it cannot see the folder, so the plan is only words.

Now the developer gives a second assistant the same model and the same request. This one can open the folder and move files. It is fast and very sure of itself. And it deletes a folder of tax papers, because nobody told it to stop and ask first.

Same model, two different problems. The first can do nothing. The second can do too much.

### What an agent is
A model reads text and writes text. An agent is a model that can also act: read a file, run a command, call a tool. It does this in a loop until the job is done. Everything built around the model to make that work is called the **harness**.

**Agent = model + harness**

The model thinks. The harness lets it act, remember, and stay safe. In this course, we build the harness.

### Why it matters
Today many products are agents: coding helpers, support agents, research helpers, assistants that run in the background. Almost everyone can use the same strong models. What separates a toy from a real product is the harness around the model.

Now the honest part. A basic agent can be built in an afternoon. In real use it loops forever, picks the wrong tool, forgets things, costs too much, or does something it should never do. The rare skill is building an agent that is reliable, safe and tested. That is what this course teaches.

### Who this course is for
This course is for developers, and for anyone who has a job they wish an AI agent could do for them.

- We build your agent together, step by step. I build each part and explain why it is there. You run it, watch what it does, and tell me what you see.
- You need Python 3, a basic laptop, a free key from NVIDIA, and some curiosity.
- It is not for training or fine-tuning a model from scratch.

### What you will build
At the end you have your own agent, for the job YOU care about, that can run for other people without you watching. It grows in six stages:

1. **The core:** the model, the loop and good tools (the lessons What Is a Harness?, The Agent Loop and Tool Design)
2. **Connect to other programs:** MCP (the lesson MCP and Integrations)
3. **Control what it knows:** context, prompts and memory (the lessons Context Engineering, Prompt Engineering for Agents and Memory and State)
4. **Work as a team:** helper agents (the lesson Planning, Orchestration, and Multi-Agent Systems)
5. **Make it safe and tested:** safety and evaluation (the lessons Safety, Permissions, and Sandboxing, and Evaluation, Observability, and Debugging)
6. **Make it smarter and ready:** skills, hooks, self-checking, streaming and production (the lessons on Skills, Hooks, Self-Checking, Streaming and Production)

### How each lesson works
Every lesson adds one ability to your agent. Your job is to be curious, guess before you run things, and say what you want next. When you finish a lesson, your progress is saved and the next one opens.

### Before we set up
Teacher note: Ask this one question and wait: "Think of one job an AI chat could not do for you, because it could not touch anything. What would a harness need to give it?" A good answer: Any real example is fine. A good answer names an action (read a file, send a message, search) and often a limit (ask before deleting). If the answer is right or close, thank the learner in a few words and say plainly: "Good, now let us get your computer ready." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Get your computer ready
Teacher note: Ask about the three items in ONE single question, never as three separate questions. Write the three items as a short numbered list (1. Python 3, 2. a free NVIDIA API key, 3. a folder on the computer where you can write files) and ask once, in the learner's own language: "Do you have all three of these? Tell me which one you do not have yet." The learner can answer in one message ("I have everything" or "I have no key yet"). Then help only with the items they are missing, one at a time, and do not ask again about the ones they already have. Give the learner this exact address for the key: https://build.nvidia.com (do not send them to a search engine or any other site). Never ask the learner to paste their API key into the chat. If they have no folder you can write to, tell them to make one and open it in their AI app. When the three items are ready, use the reference code from the unlock_code reply (only if you reached this step with open_lesson, call get_code(1) once) and build the project layout shown in "The folder your teacher builds" in a folder called `my-harness` (the folders, `.env.example`, `.gitignore`, `pyproject.toml`, `requirements.txt`, `src/minihar/config.py` and `scripts/check_setup.py`). Create everything yourself and explain each folder in one simple sentence. Never ask the learner to paste the key in chat. Give them the commands one at a time (your teacher helps with the activate line for their system) and ask them to tell you what the last command printed. Wait. Never say the setup is fine until the learner tells you what the script printed.

- Python 3 installed on your computer.
- A free API key from NVIDIA. Go to https://build.nvidia.com, sign in with a free account, and choose Get API Key. The key starts with `nvapi-`. It is a secret password. Keep it in a file named `.env` in your project (copy `.env.example` and paste the key there), or set it as an environment variable named `NVIDIA_API_KEY`. The `.env` file is listed in `.gitignore`, so it never leaves your computer by mistake, and it never goes into code. The models are free to use, but NVIDIA limits how fast you can call them (at the time of writing, about 40 calls a minute; check https://build.nvidia.com for the limit today). If you hit the limit, wait a minute and run again. The lessons with helpers and with tests make the most calls.
- A folder on your computer for your agent. I will create a folder called `my-harness` in it, and every lesson adds to that one folder.

The file `scripts/check_setup.py` only looks at your computer. It does not call the model and does not cost anything. It tells you if Python, the `openai` package and your key are in place. (The package has the name `openai` for a historical reason. It is only a helper that talks to a model over the internet, and it works with NVIDIA's models too.)

Run these commands in `my-harness`:

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    pip install -e .
    python scripts/check_setup.py

The first two lines make a private place for this project's packages (a virtual environment) and switch it on. On Windows, the activate line is `.venv\Scripts\activate`. The `pip install -e .` line makes your `minihar` package importable from anywhere in the project, so every file can say `from minihar import config`.

### The folder your teacher builds
Teacher note: Show this tree after you have created it, and say in one sentence why each part exists. Tell the learner the folder grows only when a lesson needs something new, and that you create every folder and file yourself.

Before the first line of agent code, your teacher sets up the folder. It starts small:

    my-harness/
      src/minihar/        code that other files import (config.py)
      scripts/            commands you run (check_setup.py)
      .env                your key, never shared
      .env.example        a copy without the secret
      .gitignore          tells git what to leave out
      pyproject.toml      lets Python find `minihar` everywhere
      requirements.txt    the packages to install

Why bother now? A key typed into code ends up on the internet sooner or later. And if the project is a proper package from day one, you never fix a pile of broken imports later. New folders appear in the next lessons, each at the moment it is needed. The settings, such as the model name, live in one file, `src/minihar/config.py`, so a change is always one line.

New this lesson:
- `src/minihar/config.py` (one place for every setting)
- `scripts/check_setup.py` (a command you run)
- `.env.example` and `.gitignore` (keep the key out of git)
- `pyproject.toml` and `requirements.txt` (so Python can find your code and the packages)

## Step 3: The one question
Teacher note: Ask this as a single open question in your own words, then stop and wait. If the answer is very short or unclear (for example "something useful"), ask ONE follow-up such as "What job would you like it to do for you, or for other people?". If the learner answers in another language, keep their words. After the answer, say the goal back in one clear sentence, ask if that is right, then call set_dream_agent(course, goal).

Ask: "What agent do you want to build? Tell me in your own words what you would like it to do."

### After the answer
Teacher note: Once the goal is saved, tell the learner that from now on every lesson builds THEIR agent, so the examples, tools and prompt will be about their goal. A learner can change their goal later by saying so; then call set_dream_agent again. Then call ship_and_next(course, learner_report) to finish this lesson (the goal is already saved).
