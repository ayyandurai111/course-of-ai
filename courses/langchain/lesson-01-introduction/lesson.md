# Lesson 1: Introduction

Goal: Know what LangChain is, what an agent is and what you install. Then get your computer ready and tell your teacher what agent you want to build.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Models and Messages". Its goal, in the lesson's own words, is: "talk to a model through LangChain from your own computer, and see exactly what goes in and what comes back." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: What LangChain is, what an agent is, and what you install
Teacher note: Your FIRST message to the learner is the most important message of the whole course, so make it complete, warm and beautifully organised: ONE full reply, with no stop in the middle and no question to wait for before the end. Do not mention tools, course lists or loading anything (no "let me check"). Write it in the language the learner writes in. Use this order, with a small heading for each part, short paragraphs, and bold for each key term: (1) the course name "LangChain for AI Engineers" as a big heading, one warm welcome line that says the name, and one line on what the learner will have at the end; (2) the hook, "Have you ever built an AI agent by hand?", written as a line you say yourself, not a question to be answered, then the story of the developer told in your own words like a story; (3) what LangChain is; (4) what an agent is in LangChain words, with the loop; (5) where LangChain, LangGraph and Deep Agents fit; (6) the honest part about old tutorials; (7) the packages and what each install gives you (keep the table) and why they are separate; (8) who the course is for and what they will build, in stages; (9) how each lesson works. Teach all of this content completely and in detail, leave nothing out, with no set length. Do not mention code, keys or setup yet. End the reply with one warm line saying that the next thing is a quick check, and invite them to tell you when they are ready or to ask anything. Then STOP: the check question comes after they reply (from ask_question). Apart from that check question, do not ask more questions in this step.

**Have you ever built an AI agent by hand?**

Here is a small story. A developer wants an assistant that can read the files of her project and answer questions about them. She writes everything herself. First a loop: call the model, check whether it wants a tool, run the tool, add the result to the messages, call the model again. Then code to read the model's tool request, code to keep the chat history, and code to try again when a call fails. It works, but it is a long file.

Next month she starts a second project and copies the whole file. Then her company asks for a different model, and the new model expects its messages in another format, so parts of the file must be rewritten. She keeps doing the same three jobs: run the loop, keep the history, talk to a model. LangChain is a library that already does these jobs, so she can spend her time on what is special about her agent. Its own documentation says a first agent can be written in under ten lines of code.

Now the honest part. Those ten lines still have the same parts inside: a model, tools and a loop. LangChain only ships them ready-made. In this course you first look at each part, then you use the short version. Then you know what is happening when something goes wrong.

### What LangChain is
LangChain is an open-source Python library for building with language models and agents. Its documentation says it wants to be the easiest place to start building with LLMs, while staying flexible enough for production. Two ideas matter most:

- **One standard way to talk to many models.** You write your agent once. Changing the model is a small change, not a rewrite.
- **Ready-made building blocks for agents.** Models, messages, tools, memory, and **middleware** (code that runs around every step of the agent, for example to limit costs or ask a person before something risky).

### What an agent is, in LangChain words
An **agent** is a model that can also act. In LangChain an agent is made of four things: a **model**, a list of **tools**, a **system prompt** (its instructions) and optional **middleware**. They run in a loop:

1. The model reads the messages and decides: answer now, or use a tool.
2. If it asks for a tool, your program runs the tool and adds the result to the messages.
3. The model reads the result and decides again.
4. The loop ends when the model answers without asking for any tool.

The function that builds this for you is `create_agent`. You will meet it in the Your First Agent lesson, after you have built each part by hand.

### Where LangChain, LangGraph and Deep Agents fit
There are three names you will see in the documentation, and they fit together:

- **LangChain** gives you `create_agent`, the model interface and the building blocks. It is where you start.
- **LangGraph** is the lower layer. It is a framework for long-running, stateful programs, and LangChain agents run on top of it. That is where saving progress (checkpoints), pausing for a human and streaming come from. You do not need to know it to start, and you will use it later in the course.
- **Deep Agents** is built on top of LangChain agents. It comes with planning, file tools and helper agents already included, for big multi-step jobs.

### The honest part about old tutorials
Search the internet for LangChain and you will find many tutorials with `initialize_agent`, `AgentExecutor` or `LLMChain`. That is the old way. In LangChain 1.0 the old chains moved to a package called `langchain-classic`, and `create_agent` became the standard way to build agents. This course teaches the current way. When you meet old code, you will know it is old.

### The packages, and what each install gives you
LangChain is not one package. Here are the ones you will meet:

| Package | What it gives you |
| --- | --- |
| `langchain` | `create_agent`, `init_chat_model`, middleware, and the message and tool helpers |
| `langchain-core` | The base classes everything else uses (installed for you with `langchain`) |
| `langchain-nvidia-ai-endpoints` | `ChatNVIDIA` (chat), `NVIDIAEmbeddings` and `NVIDIARerank`: the connection to NVIDIA's free hosted models |
| `langgraph` | The runtime under agents: checkpoints, interrupts, streaming (installed for you with `langchain`) |
| `langchain-classic` | The old chains and retrievers. This course does not use it |

Why is each model provider its own package? LangChain connects to hundreds of providers, and each connection (an "integration") lives in its own package. The documentation says LangChain does not bundle them on purpose, to avoid bloat. So you install `langchain` once, then add only the provider you use. In this course that is `langchain-nvidia-ai-endpoints`. If you later change provider, you add one package and change the model name. The rest of your agent stays the same.

### Who this course is for
Developers who know basic Python, and anyone with a job they wish an AI agent could do for them. You need Python 3.11 or newer, a basic laptop, a free API key from NVIDIA, and some curiosity. It is not about training a model from scratch.

### What you will build
At the end you have your own agent for the job YOU care about. It grows in five stages:

1. **The core:** models and messages, tools, your first agent, structured output
2. **Memory and knowledge:** short-term and long-term memory, and answering from your own documents (RAG)
3. **Control:** middleware, asking a person before risky actions, guardrails, retries and fallbacks
4. **Connect and scale:** MCP servers, helper agents, Deep Agents, LangGraph
5. **Ship it:** streaming, testing, tracing and production

### How each lesson works
Every lesson has two steps. In **step 1**, your teacher explains the LangChain functions of the lesson in plain words: their names, their parameters and what they return. Then you answer one question. In **step 2**, your teacher writes the code, you run it, and you tell what you saw. You also try one or two experiments to see how it behaves. You never have to write code yourself. Your job is to be curious, to guess before you run things, and to say what you want next.

### Before we set up
Teacher note: Ask this one question and wait: "Why does LangChain keep each model provider in its own package, and which provider package do you install in this course?" Turn it into a multiple-choice question with these four options, in this order: A) Every provider needs a different Python version; here you install langchain-openai. B) Only one provider can exist on a computer; here you install langchain-core. C) You install only the provider you use; here that is langchain-nvidia-ai-endpoints. D) Provider code is hidden inside langchain; here you install nothing extra. (the right option is C; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Get your computer ready, and tell your goal
Teacher note: Ask about the three items in ONE single question, never as three separate questions. Write the three items as a short numbered list (1. Python 3.11 or newer, 2. a free NVIDIA API key, 3. a folder on the computer where you can write files) and ask once, in the learner's own language: "Do you have all three of these? Tell me which one you do not have yet." The learner can answer in one message ("I have everything" or "I have no key yet"). Then help only with the items they are missing, one at a time, and do not ask again about the ones they already have. Give the learner this exact address for the key: https://build.nvidia.com (do not send them to a search engine or any other site). Never ask the learner to paste their API key into the chat. If they have no folder you can write to, tell them to make one and open it in their AI app. When the three items are ready, use the reference code from the unlock_code reply (only if you reached this step with open_lesson, call get_code(1) once) and build the project layout shown in "The folder your teacher builds" in a folder called `my-langchain` (the folders, `.env.example`, `.gitignore`, `pyproject.toml`, `requirements.txt`, `src/mylc/__init__.py`, `src/mylc/config.py` and `scripts/check_setup.py`). Create everything yourself and explain each folder in one simple sentence. Give the learner the commands one at a time (help with the activate line for their system) and ask them to tell you what the last command printed. Then STOP and wait. Never say the setup is fine until the learner tells you what the script printed. When they tell you what it printed, go on to "Your goal" below (if the script printed problems, fix them together first and wait for the new output). Do not call check_run or mark_done yourself.

- Python 3.11 or newer installed on your computer. (LangChain 1.x needs at least 3.10, and the Deep Agents lessons later need 3.11, so we use 3.11 from the start.)
- A free API key from NVIDIA. Go to https://build.nvidia.com, sign in with a free account, and choose Get API Key. The key starts with `nvapi-`. It is a secret password. Keep it in a file named `.env` in your project (copy `.env.example` and paste the key there), or set it as an environment variable named `NVIDIA_API_KEY`. The `.env` file is listed in `.gitignore`, so it never leaves your computer by mistake, and it never goes into code. The models are free to use, but NVIDIA limits how fast you can call them, so if you hit the limit, wait a minute and run again.
- A folder on your computer for your agent. Your teacher will create a folder called `my-langchain` in it, and every lesson adds to that one folder.

The file `scripts/check_setup.py` only looks at your computer. It does not call the model and does not cost anything. It tells you if Python, `langchain`, `langchain-nvidia-ai-endpoints` and your key are in place. (The package `langchain-nvidia-ai-endpoints` is imported in Python as `langchain_nvidia_ai_endpoints`: dashes in the install name, underscores in code.)

Run these commands in `my-langchain`:

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    pip install -e .
    python scripts/check_setup.py

The first two lines make a private place for this project's packages (a virtual environment) and switch it on. On Windows, the activate line is `.venv\Scripts\activate`. The `pip install -e .` line makes your own code, a package called `mylc`, importable from every file, so a file can say `from mylc import config`.

### The folder your teacher builds
Teacher note: Show this tree after you have created it, and say in one sentence why each part exists. Tell the learner the folder grows only when a lesson needs something new, and that you create every folder and file yourself.

    my-langchain/
      src/mylc/           code that other files import (config.py)
      scripts/            commands you run (check_setup.py)
      .env                your key, never shared
      .env.example        a copy without the secret
      .gitignore          tells git what to leave out
      pyproject.toml      lets Python find `mylc` everywhere
      requirements.txt    the packages to install

Why bother now? A key typed into code ends up on the internet sooner or later. And if the project is a proper package from day one, you never fix a pile of broken imports later. The settings, such as the model name, live in one file, `src/mylc/config.py`, so a change is always one line.

New this lesson:
- `src/mylc/config.py` (one place for every setting)
- `scripts/check_setup.py` (a command you run)
- `.env.example` and `.gitignore` (keep the key out of git)
- `pyproject.toml` and `requirements.txt` (so Python can find your code and the packages)

### Your goal
Teacher note: Only after the learner has told you that the setup script printed that everything is fine, ask this as a single OPEN question in your own words, with no options, then stop and wait. If the answer is very short or unclear (for example "something useful"), ask ONE follow-up such as "What job would you like it to do for you, or for other people?". If the learner answers in another language, keep their words. After the answer, say the goal back in one clear sentence, ask if that is right, then call set_dream_agent(course, goal). Once the goal is saved, tell the learner that from now on every lesson builds THEIR agent, so the examples, tools and prompt will be about their goal. A learner can change their goal later by saying so; then call set_dream_agent again. Then call ship_and_next(course, learner_report) with the learner's own words about what the setup script printed: it records the run and finishes this lesson (the goal is already saved).

Ask: "What agent do you want to build? Tell me in your own words what you would like it to do."
