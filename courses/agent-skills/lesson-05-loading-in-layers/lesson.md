# Lesson 5: Loading in Layers, and Scripts

Goal: Load a skill in three levels, and let it read files and run small scripts safely.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Same Skill, Different Models". Its goal, in the lesson's own words, is: "Run the same skills on more than one model, and see where they differ." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Three levels, and a program inside a skill
Teacher note: Tell the story, then the three levels one by one, then scripts and the walls around them. Keep it simple. End with the question note.

A team has forty skills. At first, they put every skill's full text in the prompt. The agent becomes slow and expensive, and it starts to mix up the instructions of different skills. Then they change one thing: the agent sees only a short entry for each skill, and loads the full text of a skill only when it needs that skill.

### The three levels
This idea is called **progressive disclosure**. Each skill has three levels, and the agent reads a level only when it is needed:
1. **Level 1: the name and the description.** About a hundred tokens for each skill. Always in the prompt. This is what the last lessons tested.
2. **Level 2: the body.** The instructions in SKILL.md, loaded only when the agent picks this skill. The format recommends keeping it under 5,000 tokens.
3. **Level 3: the files.** Notes in `references/` and programs in `scripts/`. The agent reads or runs one only when the body says to. A reference file can be as long as you want, because it costs nothing until it is read.

So a skill can hold a lot of detail, and the agent still starts small.

### Why a skill has scripts
Models are good at judgment and weak at exact work, such as adding thirty numbers. A small program is exact, fast and always the same. So instead of telling the agent "add up the amounts", the skill says "run `scripts/total.py` and copy its numbers". The agent decides. The program calculates. And only the output of the program enters the conversation, not the code.

### Walls around files and scripts
A skill folder may come from someone else, and the agent will do what the instructions say. So the loader checks every step:
- A file path must stay **inside the skill folder**. A path such as `../../secrets` is refused.
- Only Python files in the skill's `scripts/` folder can run.
- The script runs with **no secrets** from your environment, a **time limit**, and a **cap on its output**.
- File paths given to a script must stay inside your project.

These walls are for learning. They stop honest mistakes and simple tricks, and they are not a replacement for a real sandbox. "Trust, Sharing and Your Own Tool" returns to trust.

### Before the code
Teacher note: Ask this one question and wait: "What are the three levels of a skill, and when does each one reach the model?" A good answer: Level 1, the name and description, is always in the prompt. Level 2, the body, is loaded when the skill is chosen. Level 3, the files and scripts, is used only when the body asks for them. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: The loader and an agent that uses it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(5) once). New files: src/skillkit/loader.py, skill_agent.py, meter.py, scripts/show_levels.py, scripts/run_agent.py, tests/test_loader.py, samples/expenses.csv, and in skills/expense-report: SKILL.md, references/policy.md and scripts/total.py. Now give the learner's OWN skill a level 3: one reference file with the longer notes that do not belong in the body, and, if their job has exact calculation or a fixed format to check, one small script in scripts/ that prints its result. Add a sample input under samples/ and a question in their world to run. If a script does not fit their job, give them a reference file only. Point at: `activate` (level 2), `read_resource` and `run_script` (level 3), `_inside` (the path check), and the three tools in skill_agent.py. Run one command at a time and wait for the learner's report: `python scripts/show_levels.py`, `python -m unittest discover -s tests`, then `python scripts/run_agent.py`. For run_agent, ask them to read the line "Skill actions" and the final report. Never say the agent used the right levels until they tell you the actions.

Your teacher builds the loader with the three levels, the walls, and an agent that loads skills when it needs them.

### What the code adds
- `loader.py` has the three levels: `catalog`, `activate`, and `read_resource` with `run_script`. Every path and every script run is checked.
- `skill_agent.py` is an agent loop with three tools: `load_skill`, `read_resource`, and `run_script`.
- `meter.py` counts model rounds, tool calls and tokens.
- The `expense-report` skill now has a reference file and a script, and `samples/expenses.csv` holds nine expenses.
- `scripts/show_levels.py` prints how much text each skill has at each level.
- `scripts/run_agent.py` gives the agent a task and prints the actions it took.

Run these in `my-skills`, one at a time:

    python scripts/show_levels.py

No model call. Look at the three columns. Which skill has the biggest level 3?

    python -m unittest discover -s tests

    python scripts/run_agent.py

The agent should load the expense-report skill, run its script, and read the policy. Look at the line that starts with "Skill actions".

## Step 3: Break it
Teacher note: One experiment at a time. Put the files back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, look at the test named `test_paths_outside_the_skill_are_refused`. Ask your teacher to explain each of the three bad paths. Why does a path with `..` in it matter?

Second, ask your teacher to change a limit in `references/policy.md`, for example the limit for one meal, and run `python scripts/run_agent.py` again. Did the report change? The reference file is read only when needed, so it is the right place for facts that change.

Third, ask your teacher to run the agent with the question "What is the capital of France?". Did it load any skill? It should not.

### Before you go on
You now have an agent that loads skills the way real agents do. Everything so far used one model. But a skill is only text, and every model reads text a little differently. The next lesson puts your skills in front of more than one model: "Same Skill, Different Models".
