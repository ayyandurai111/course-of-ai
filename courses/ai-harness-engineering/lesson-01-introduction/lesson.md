# Lesson 1: Introduction

Goal: Know what an agent is, why it matters and how this course works. Then get your computer ready and tell your teacher what agent you want to build.

## Step 1: What an agent is, why it matters, and what you will build
Teacher note: Speak in short, warm sentences and do not rush. Ask the hook question first and wait for the answer. Then tell the story in your own words. Do not mention code, keys or setup yet. After the story, ask: "What do you think was missing?" Wait. Do NOT offer a menu of agent types. Then go on slowly, one part at a time: what an agent is, why it matters (two or three real uses, then the honest part, no salaries or numbers), who the course is for (in your own words), the six stages in one line each (do not list all 16 lessons), and how each lesson works (keep it short). Do not ask more questions until Step 3.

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

1. **The core:** the model, the loop and good tools (lessons 2 to 4)
2. **Connect to other programs:** MCP (lesson 5)
3. **Control what it knows:** context, prompts and memory (lessons 6 to 8)
4. **Work as a team:** helper agents (lesson 9)
5. **Make it safe and tested:** safety and evaluation (lessons 10 and 11)
6. **Make it smarter and ready:** skills, hooks, self-checking, streaming and production (lessons 12 to 17)

### How each lesson works
Every lesson adds one ability to your agent. Your job is to be curious, guess before you run things, and say what you want next. When you finish a lesson, your progress is saved and the next one opens.

### Ready to build?
Teacher note: First check that the learner understood the idea. Then ask: "Shall we get your computer ready now?" Wait for a clear yes. Do not call get_lesson_code, do not create or change any file, and do not give any command until the learner says yes. If the learner says no or has questions, explain again in simple words, then ask once more.

## Step 2: Get your computer ready
Teacher note: Go through the three items one at a time and ask the learner if they have each one. Give the learner this exact address for the key: https://build.nvidia.com (do not send them to a search engine or any other site). Never ask the learner to paste their API key into the chat. If they have no folder you can write to, tell them to make one and open it in their AI app. When the three items are ready, call get_lesson_code(1) and build the project layout shown in "The folder your teacher builds" in a folder called `my-harness` (the folders, `.env.example`, `.gitignore`, `pyproject.toml`, `requirements.txt`, `src/minihar/config.py` and `scripts/check_setup.py`). Create everything yourself and explain each folder in one simple sentence. Never ask the learner to paste the key in chat. Give them the commands one at a time (your teacher helps with the activate line for their system) and ask them to tell you what the last command printed. Wait. Never say the setup is fine until the learner tells you what the script printed.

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
Teacher note: Ask this as a single open question in your own words, then stop and wait. If the answer is very short or unclear (for example "something useful"), ask ONE follow-up such as "What job would you like it to do for you, or for other people?". If the learner answers in another language, keep their words. After the answer, say the goal back in one clear sentence, ask if that is right, then call save_goal(course, goal).

Ask: "What agent do you want to build? Tell me in your own words what you would like it to do."

### After the answer
Teacher note: Once the goal is saved, tell the learner that from now on every lesson builds THEIR agent, so the examples, tools and prompt will be about their goal. A learner can change their goal later by saying so; then call save_goal again. Then call get_exercise(1).
