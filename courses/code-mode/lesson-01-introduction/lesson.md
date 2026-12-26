# Lesson 1: Introduction

Goal: Know what Code Mode is and why it matters. Then get your computer ready and tell your teacher what agent you want to build.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "The Cost of One-by-One Tool Calls". Its goal, in the lesson's own words, is: "See, with real numbers, what normal tool calling costs when a job needs many tools and many results." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: What Code Mode is, why it matters, and what you will build
Teacher note: Your FIRST message to the learner is the most important message of the whole course, so make it complete, warm and well organised: ONE full reply, with no stop in the middle and no question to wait for before the end. Do not mention tools, course lists or loading anything (no "let me check"). Write it in the language the learner writes in. Use this order, with a small heading for each part, short paragraphs, and bold for each key term: (1) the course name as a big heading, one warm welcome line, and one line on what the learner will have at the end; (2) the hook and the story of the two developers, told in your own words like a story; (3) what Code Mode is; (4) why it works; (5) where the idea comes from, and when not to use it; (6) who the course is for; (7) what you will build, in eight small steps; (8) how each lesson works. Then end with the one question note below. Keep every sentence short and plain.

**Have you ever watched an AI agent open the same kind of file again and again, slowly, until it got confused?**

Here is a small story. A developer builds an agent for a shop team. The agent has six tools: list orders, get one order, list customers, get one customer, and two more for products. Someone asks: "Which three customers have the highest total in cancelled orders?"

The agent asks for page 1 of the orders. Twenty orders come back, with every detail. It asks for page 2. Twenty more. It keeps going, and every result stays in the conversation. At the next call, the model must read all of it again. After a dozen calls the conversation is huge, the answer is slow and costly, and sometimes the model adds up a number wrong.

A second developer gives the same model the same six tools, but in a different way. The model gets ONE tool: "run this program". It writes a short program, about ten lines: loop over the pages, keep the cancelled orders, add up the totals, print three lines. The program runs, calls the six functions as many times as it needs, and gives back only those three lines. The model reads three lines and answers.

Same model, same tools, same question. The difference is where the work happens.

### What Code Mode is
In normal tool calling, the model asks for one tool at a time, and every result comes back to the model. In **Code Mode**, the tools become functions in a programming language, and the model writes a short program that calls them. The program runs in a safe place called a **sandbox**. Only what the program prints goes back to the model.

**The model plans in code, and the code does the heavy work.**

### Why it works
- Models are very good at writing code. A loop, a filter or a sum is easy for code and awkward for a model that has to do it in its head.
- Big results stay inside the program. The model sees only the few lines it asked to print.
- Many steps happen in one go. The program calls ten tools without going back to the model ten times.
- With many tools, the model does not have to read a long list of descriptions before it starts. It can look up the few it needs.

### Where the idea comes from, and when not to use it
Several teams found this idea at about the same time. At the time of writing, Cloudflare describes giving an agent a whole API in about 1,000 tokens, and Anthropic describes an example where tool definitions and results shrank from about 150,000 tokens to about 2,000. Check their own posts for the details, because the numbers depend on the job.

Code Mode is not always better. For an agent with two or three tools, where each question needs one call, normal tool calling is simpler, and the last lesson shows how to choose with real numbers.

### Who this course is for
This course is for developers, and for anyone who has a job they wish an AI agent could do with many tools.

- We build your agent together, step by step. I build each part and explain why it is there. You run it, watch what it does, and tell me what you see.
- You need Python 3, a basic laptop, a free key from NVIDIA, and some curiosity.
- It is not about training a model. It is about the program around the model, called the harness.

### What you will build
At the end you have your own Code Mode agent that is safe, tested and measured. It grows in eight small steps:

1. **Introduction:** what Code Mode is, and the goal you want to reach (this lesson)
2. **The Cost of One-by-One Tool Calls:** see, with real numbers, what normal tool calling costs
3. **Write Code, Not Calls:** the model writes a program, and your code runs it
4. **A Safe Room for Code:** run that code in a sandbox with limits
5. **Tools as a Typed API:** write each tool once, and use tools from an MCP server
6. **Find Tools and Trim Results:** let the code look tools up, and keep big results small
7. **Approvals and Attacks:** a person approves every change, and tricks in the data are stopped
8. **Measure It and Know When to Skip It:** compare both ways, and choose on purpose

### How each lesson works
Every lesson adds one ability to your agent. Your job is to be curious, guess before you run things, and say what you want next. When you finish a lesson, your progress is saved and the next one opens.

### Before we set up
Teacher note: Ask this one question and wait: "Think of a job where an agent has to look at a lot of data before it can answer. What should the model read, and what should a program do for it?" A good answer: Any real example works. A good answer says that a program should do the looping, the filtering or the adding, and that the model should read only a short result. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now let us get your computer ready." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Get your computer ready
Teacher note: Ask about the three items in ONE single question, never as three separate questions. Write the three items as a short numbered list (1. Python 3, 2. a free NVIDIA API key, 3. a folder on the computer where you can write files) and ask once, in the learner's own language: "Do you have all three of these? Tell me which one you do not have yet." The learner can answer in one message ("I have everything" or "I have no key yet"). Then help only with the items they are missing, one at a time, and do not ask again about the ones they already have. Give the learner this exact address for the key: https://build.nvidia.com (do not send them to a search engine or any other site). Never ask the learner to paste their API key into the chat. If they have no folder you can write to, tell them to make one and open it in their AI app. When the three items are ready, use the reference code from the unlock_code reply (only if you reached this step with open_lesson, call get_code(1) once) and build the project layout shown in "The folder your teacher builds" in a folder called `my-codemode` (the folders, `.env.example`, `.gitignore`, `pyproject.toml`, `requirements.txt`, `src/codemode/config.py`, `src/codemode/llm.py` and `scripts/check_setup.py`). Create everything yourself and explain each folder in one simple sentence. Give the learner the commands one at a time (help with the activate line for their system) and ask them to tell you what the last command printed. Wait. Never say the setup is fine until the learner tells you what the script printed.

- Python 3 installed on your computer.
- A free API key from NVIDIA. Go to https://build.nvidia.com, sign in with a free account, and choose Get API Key. The key starts with `nvapi-`. It is a secret password. Keep it in a file named `.env` in your project (copy `.env.example` and paste the key there), or set it as an environment variable named `NVIDIA_API_KEY`. The `.env` file is listed in `.gitignore`, so it never leaves your computer by mistake, and it never goes into code. The models are free to use, but NVIDIA limits how fast you can call them (at the time of writing, about 40 calls a minute; check https://build.nvidia.com for the limit today). If you hit the limit, wait a minute and run again.
- A folder on your computer for your agent. I will create a folder called `my-codemode` in it, and every lesson adds to that one folder.

The file `scripts/check_setup.py` only looks at your computer. It does not call the model and does not cost anything. It tells you if Python, the `openai` package and your key are in place. (The package has the name `openai` for a historical reason. It is only a helper that talks to a model over the internet, and it works with NVIDIA's models too.)

### The folder your teacher builds
- `src/codemode/` holds your agent's code. `config.py` has the settings, and `llm.py` is the one place that talks to the model.
- `scripts/` holds small programs you run. `check_setup.py` checks your computer.
- `.env` holds your secret key. It is never copied anywhere.

Run these commands in `my-codemode`:

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    pip install -e .
    python scripts/check_setup.py

On Windows, the activate line is `.venv\Scripts\activate`. When the last command prints "All good", you are ready.

## Step 3: The one question
Teacher note: Ask this as a single open question in your own words, then stop and wait. If the answer is very short or unclear (for example "something useful"), ask ONE follow-up such as "What job would you like it to do for you, or for other people?". If the learner answers in another language, keep their words. After the answer, say the goal back in one clear sentence, ask if that is right, then call set_dream_agent(course, goal).

Ask: "What agent do you want to build? Tell me in your own words what job it should do, and what kind of information or tools it would work with."

### After the answer
Teacher note: Once the goal is saved, tell the learner that from now on every lesson builds THEIR agent, so the pretend data, the tools and the questions will be about their goal. A learner can change their goal later by saying so; then call set_dream_agent again. Then call ship_and_next(course, learner_report) to finish this lesson (the goal is already saved).

You now have a goal. In the next lesson, your teacher builds a small pretend world for your agent and measures what a normal agent costs in it.
