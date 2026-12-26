# Lesson 1: Introduction

Goal: Know what an agent skill is and why it matters. Then get your computer ready and tell your teacher what job you want your first skill to teach.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "The Anatomy of a Skill". Its goal, in the lesson's own words, is: "Read and check a skill folder: the SKILL.md file, its two required fields, and the folders around it." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: What a skill is, why it matters, and what you will build
Teacher note: Your FIRST message to the learner is the most important message of the whole course, so make it complete, warm and well organised: ONE full reply, with no stop in the middle and no question to wait for before the end. Do not mention tools, course lists or loading anything (no "let me check"). Write it in the language the learner writes in. Use this order, with a small heading for each part, short paragraphs, and bold for each key term: (1) the course name as a big heading, one warm welcome line, and one line on what the learner will have at the end; (2) the hook and the story of the new coworker, told in your own words like a story; (3) what a skill is; (4) why it works; (5) what a skill is not, and when not to use one; (6) who the course is for; (7) what you will build, in eight small steps; (8) how each lesson works. Then end with the one question note below. Keep every sentence short and plain.

**Imagine you hire a very smart coworker. On day one, they do a good job, but not YOUR way.**

Here is a small story. A team writes meeting notes every week. They ask an AI agent to summarise each meeting. Monday's notes come back with a list. Tuesday's come back as a paragraph. On Wednesday the agent invents an owner for a task that nobody took. The agent is not bad at its job. It simply does not know how this team works.

So the team writes one page for the agent: the steps to follow, the format they like, and the mistakes to avoid. Now the agent does the job the same way every time. But a page for every job would fill the agent's memory, so the team puts each page in its own small folder, and the agent opens a folder only when the job calls for it.

That folder is a **skill**.

### What a skill is
A **skill** is a folder with one required file, `SKILL.md`. The file has a short name and description at the top, and your instructions below. The agent sees the name and description of every skill at the start. When a request matches one, the agent loads the full instructions and follows them. A skill can also hold extra files and small programs for the agent to use.

**A skill is a note for a new coworker, written so a machine can find it and follow it.**

### Why it works
- The agent starts small. It reads only a name and a short description for each skill, so you can have many skills without a huge prompt.
- The agent loads detail only when it needs it. The long instructions are not read until the job arrives.
- You write it once and use it many times. Your way of working becomes a file you can share, fix and keep.
- The format is simple text. At the time of writing, several agent tools read skills in this shared format, so a skill can travel. The course shows where it travels well and where it does not.

### What a skill is not
A skill is not a tool that does something in the world, such as sending an email. A tool is an action. A skill is knowledge and a way of working. A skill can use tools, and it can include small scripts, but its main job is to teach.

A skill is also not the right place for a one-off request. If you will use the instructions once, just type them. Skills are for jobs that come back.

### Who this course is for
This course is for anyone who wants an AI agent to do a job their way, and for developers who build agents.

- We build your skills together, step by step. I build each part and explain why it is there. You run it, watch what it does, and tell me what you see.
- You need Python 3, a basic laptop, a free key from NVIDIA, and some curiosity.
- You do not train any model. You write instructions, and you test them.

### What you will build
At the end you have your own skill, tested, checked and ready to share, and a small toolkit that does the checking. It grows in eight small steps:

1. **Introduction:** what a skill is, and the job you want to teach (this lesson)
2. **The Anatomy of a Skill:** the file, its rules, and a checker
3. **Descriptions That Trigger:** how the agent decides to use your skill, and how to test it
4. **Writing the Instructions:** steps, a format, and the mistakes to warn about
5. **Loading in Layers, and Scripts:** how a skill is loaded in three levels, and how it can run a program
6. **Same Skill, Different Models:** run one skill on more than one model, and see where they differ
7. **Portability:** make a skill work in agents that can do less
8. **Trust, Sharing and Your Own Tool:** check a skill you did not write, share yours, and finish your toolkit

### How each lesson works
Every lesson adds one ability to your toolkit. Your job is to be curious, guess before you run things, and say what you want next. When you finish a lesson, your progress is saved and the next one opens.

### Before we set up
Teacher note: Ask this one question and wait: "Think of a job you explain again and again. What would you write in a note for a new coworker, so they do it your way?" A good answer: Any real job works. A good answer names the steps to follow, the format of the result, or the mistakes to avoid. That is what goes into a skill. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now let us get your computer ready." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Get your computer ready
Teacher note: Ask about the three items in ONE single question, never as three separate questions. Write the three items as a short numbered list (1. Python 3, 2. a free NVIDIA API key, 3. a folder on the computer where you can write files) and ask once, in the learner's own language: "Do you have all three of these? Tell me which one you do not have yet." The learner can answer in one message ("I have everything" or "I have no key yet"). Then help only with the items they are missing, one at a time, and do not ask again about the ones they already have. Give the learner this exact address for the key: https://build.nvidia.com (do not send them to a search engine or any other site). Never ask the learner to paste their API key into the chat. If they have no folder you can write to, tell them to make one and open it in their AI app. When the three items are ready, use the reference code from the unlock_code reply (only if you reached this step with open_lesson, call get_code(1) once) and build the project layout shown in "The folder your teacher builds" in a folder called `my-skills` (the folders, `.env.example`, `.gitignore`, `pyproject.toml`, `requirements.txt`, `src/skillkit/config.py`, `src/skillkit/llm.py` and `scripts/check_setup.py`). Create everything yourself and explain each folder in one simple sentence. Give the learner the commands one at a time (help with the activate line for their system) and ask them to tell you what the last command printed. Wait. Never say the setup is fine until the learner tells you what the script printed.

- Python 3 installed on your computer.
- A free API key from NVIDIA. Go to https://build.nvidia.com, sign in with a free account, and choose Get API Key. The key starts with `nvapi-`. It is a secret password. Keep it in a file named `.env` in your project (copy `.env.example` and paste the key there), or set it as an environment variable named `NVIDIA_API_KEY`. The `.env` file is listed in `.gitignore`, so it never leaves your computer by mistake, and it never goes into code. The models are free to use, but NVIDIA limits how fast you can call them (at the time of writing, about 40 calls a minute; check https://build.nvidia.com for the limit today). If you hit the limit, wait a minute and run again.
- A folder on your computer for your toolkit. I will create a folder called `my-skills` in it, and every lesson adds to that one folder.

The file `scripts/check_setup.py` only looks at your computer. It does not call the model and does not cost anything. It tells you if Python, the `openai` package and your key are in place. (The package has the name `openai` for a historical reason. It is only a helper that talks to a model over the internet, and it works with NVIDIA's models too.)

### The folder your teacher builds
- `src/skillkit/` holds your toolkit's code. `config.py` has the settings, and `llm.py` is the one place that talks to the model.
- `scripts/` holds small programs you run. `check_setup.py` checks your computer.
- `.env` holds your secret key. It is never copied anywhere.
- Later, a `skills/` folder will hold your skills. Each skill is one folder inside it.

Run these commands in `my-skills`:

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    pip install -e .
    python scripts/check_setup.py

On Windows, the activate line is `.venv\Scripts\activate`. When the last command prints "All good", you are ready.

## Step 3: The one question
Teacher note: Ask this as a single open question in your own words, then stop and wait. If the answer is very short or unclear (for example "something useful"), ask ONE follow-up such as "What job would you like the agent to do the same way every time?". If the learner answers in another language, keep their words. After the answer, say the goal back in one clear sentence, ask if that is right, then call set_dream_agent(course, goal).

Ask: "What job do you want your first skill to teach an agent? Tell me in your own words what the job is, and who will use the result."

### After the answer
Teacher note: Once the goal is saved, tell the learner that from now on every lesson builds THEIR skill beside the three example skills, so the words, the tests and the samples will be about their job. A learner can change their goal later by saying so; then call set_dream_agent again. Then call ship_and_next(course, learner_report) to finish this lesson (the goal is already saved).

You now have a goal. In the next lesson, your teacher builds the checker that tells you if a skill follows the format, and you write the first small version of your own skill.
