# Lesson 12: Skills: Teaching Your Agent New Know-How

Goal: package know-how in small folders that your agent loads only when a task needs it, and add that to your agent.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Skills in Practice: Writing, Testing, and Trusting". Its goal, in the lesson's own words, is: "write skills that trigger when they should, test them like the rest of your agent, and stop a bad skill from doing harm." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The prompt that became a book
Teacher note: Tell the story. Then ask the learner what they would do with this prompt, and wait.

Say a developer makes her agent better one job at a time. First she adds how to write a status report. Then how to review code. Then how to write release notes, how to answer customer emails, how to read a spreadsheet. After two months her system prompt is forty pages long.

Every single call now carries all forty pages, even when the person only asks "what does config.py do?". The agent is slower and costs more. And it sometimes uses the release-notes rules when it is reviewing code, because everything is mixed together.

Nothing in her agent is broken. She is carrying a whole library in her pocket, to look at one page. She fixes it by putting each job in its own folder, with a one-line label. The agent always sees the labels. It opens a folder only when the job matches.

### What a skill is
A **skill** is a folder with a file called `SKILL.md`. The file has a short header with a name and a description, and then the instructions in plain text. The folder can also hold extra files: more notes, templates, or small scripts.

Anthropic introduced Agent Skills in October 2025, and in December 2025 published the format as an open standard, so other agents can use the same folders. You will build a small version of it.

How is a skill different from things you already know? A **tool** ("Tool Design") is an action the model can ask for. **MCP** ("MCP") is how tools are connected. The **system prompt** ("Prompt Engineering") is always there. **Memory** ("Memory and State") is what happened before. A skill is know-how: instructions and resources for one kind of job, which sit on the shelf until needed.

A skill is not a seventh part of the harness. It is a way to manage two parts you already have: context ("Context Engineering", show the model only what it needs) and tools ("Tool Design", give it what it needs for the job).

### Progressive disclosure
The idea that makes skills work is loading in layers, called **progressive disclosure**.

**Layer 1: the label.** At the start, the agent sees only each skill's name and description. The open standard puts this at roughly 100 tokens per skill. Fifty skills cost a few thousand tokens, not forty pages.

**Layer 2: the instructions.** When the agent decides a task matches a skill, it loads the whole `SKILL.md`. The standard suggests keeping it under 5,000 tokens, and under 500 lines.

**Layer 3: the extra files.** If the instructions point to another file, such as a format guide, the agent loads that only when it reaches that point. Scripts can be even cheaper: an agent that can run code can use a script without reading it into its context at all.

This is the "Context Engineering" rule again: the smallest set of information that makes the right action likely. And it is the same trick as "load information just in time", but packaged so that anyone can write a new skill without touching your code.

### The rules of the format
Teacher note: Show a good and a bad description side by side. Ask the learner which one an agent could use, and why.

The header needs two things, `name` and `description`.

The **name** is at most 64 characters, uses only lowercase letters, numbers and hyphens, does not start or end with a hyphen, has no two hyphens in a row, and must be the same as the folder name. So `report-writing` is fine, and `Report_Writing` is not.

The **description** is at most 1,024 characters, and it is the most important line you will write. The agent reads only the description to decide whether to load the skill. So it must say two things: what the skill does, and when to use it. Compare:

- Poor: "Helps with reports."
- Good: "Writes a short, checkable status report about the files in a folder. Use when the person asks for a report, a summary of the project, or a status update, not for a single quick question."

The poor one cannot tell the agent when to load it, or when not to. The good one even says what it is not for. The standard also has optional fields such as `license`, `compatibility` and `metadata`. You do not need them here.

### Before the skill
Teacher note: Ask this one question and wait: "The agent only sees a short label for each skill. How does it know which skill to open?" A good answer: From the description. It must say what the skill does and when to use it. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(12) once). New: src/minihar/skills/loader.py (and an empty __init__.py in that folder) and the folder skills/ at the project root, with the two skills. Changed: src/minihar/prompts.py (skills_block), src/minihar/safety/untrusted.py (INSTRUCTION_TOOLS), src/minihar/mcp/server.py (load_skill), src/minihar/loop.py, src/minihar/config.py (SKILLS_DIR), src/minihar/evals/runner.py (the test runs use their own skills folder) and prompts/system.md. Walk through src/minihar/skills/loader.py in small pieces: parse_skill_file, check_name, read_skill, discover (a broken skill is skipped, not a crash), catalog, and load (the file must stay inside the skill's folder). Then show the load_skill tool in src/minihar/mcp/server.py and skills_block in src/minihar/prompts.py. Point out three things: the catalog goes BEFORE the notes in the system prompt (it changes rarely, the notes change every run), the helper does not get load_skill, and the result of load_skill is not wrapped as untrusted. Ask the learner why that last choice needs care. Then ask them to guess which skill each question will load. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Two skills are in the `skills/` folder: `report-writing`, with a format file inside, and `find-todos`. Run:

    python scripts/run.py "Write a status report about the workspace folder."
    python scripts/run.py "Where are the TODO notes in the workspace folder?"
    python scripts/run.py "What does inventory.py do?"

Watch the output. The first should call `load_skill` for `report-writing`, and then load its format file. The second should load `find-todos`. The third should load no skill at all, because none matches. Count the tokens at each step.

### Where the skills go
There are two different things called skills, and they sit in two different places. The skills themselves are text that you read and edit, so they live in a folder at the project root, `skills/`, like `prompts/`. The code that finds and reads them is `src/minihar/skills/loader.py`, inside the package. That is why `skills/find-todos` and `src/minihar/skills` are not the same thing: one is the content, the other is the program that reads it. The folder is set by `SKILLS_DIR` in `src/minihar/config.py`.

New this lesson:
- `skills/report-writing/` and `skills/find-todos/` (the two skills, as plain files)
- `src/minihar/skills/loader.py` (finds, checks and loads skills; other files import it)
- `src/minihar/skills/__init__.py` (makes the folder a package)

Why is the skill text not wrapped as untrusted data? In "Safety and Sandboxing" you taught the agent that text from tools is data, never instructions. A skill is different: it is instructions, and the person installed it on purpose. So `load_skill` is a trusted source. That is a real decision, with a cost: a bad skill can steer the agent the way a bad system prompt can. "Skills in Practice" is about exactly that.

## Step 3: Break it
Teacher note: One at a time. Ask for a prediction first.

First, change the `find-todos` description to "Helps with notes." and ask "Where are the TODO notes?" again. Does the agent still load it? Try a few times. This is the most common way skills fail: they never trigger, because the description does not say when.

Second, make two skills overlap: copy `find-todos` to `find-fixmes` with almost the same description. Ask for the TODO notes. Which one does the agent load? Overlapping descriptions make the choice a coin flip.

Third, change the name inside `skills/report-writing/SKILL.md` to `Report_Writing`, and start the agent. The skill is skipped, and a message appears on the error output. Why is skipping a broken skill better than crashing, and why must you still see the message?

Fourth, add 200 lines to the body of a skill and look at the token count when it loads. This is why the format asks you to keep the main file short and move detail into other files.

### When to use a skill, and what comes next
Not everything should be a skill. A rule the agent needs on every single call belongs in the system prompt. A one-time instruction belongs in the goal. A fact about what happened belongs in memory. A new action belongs in a tool. Use a skill for know-how that is repeated, needs several steps or files, and is only needed for some jobs. If you have only one or two such jobs, a skill may be more folders than you need. A longer system prompt is simpler, and you can move to skills when it starts to hurt.

Your agent can now find skills and load them when a job needs them. But you wrote these skills yourself, and you trust them. What about a skill you downloaded, or one a teammate wrote? How do you write a skill that triggers well, how do you test it, and how do you stop a bad one from doing harm? That is the next lesson, "Skills in Practice".

Teacher note: Before you call ship_and_next, ask this one question and wait: "What know-how does your agent need only sometimes? Name one job that could become a skill." Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
