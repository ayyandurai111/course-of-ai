# Lesson 7: Portability

Goal: Make a skill work in agents that can do less, by saying what it needs and giving a fallback.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Trust, Sharing and Your Own Tool". Its goal, in the lesson's own words, is: "Check a skill you did not write, share yours with a fingerprint, and put your tools into one command line tool." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: A skill that travels
Teacher note: Tell the story, then explain what an agent can or cannot do, and the four habits that make a skill portable. End with the question note.

A developer writes an expense skill for an agent that can run Python scripts. The skill says: "Run `scripts/total.py` and use its numbers. Never add them yourself." It works well. A colleague loads the same skill in another agent, one that cannot run scripts. The agent loads the skill and reads the rule. It cannot run the script, and it was told not to add the numbers itself. So it makes up a total, or it stops. There is no error, only a wrong report.

The skill is fine. It was written for one kind of agent, and it never said so.

### What agents can and cannot do
Two agents can load the same skill and still differ. We describe an agent by three questions:
- Can it **read files** inside a skill, such as `references/policy.md`?
- Can it **run scripts**?
- Is an **MCP server** connected, for skills that name a tool from one?

An agent may also ask a person before it reads a file or runs a script. And the optional fields in the frontmatter, such as `allowed-tools`, may be honoured by one agent and ignored by another.

### Four habits of a portable skill
1. **Say what you need.** The `compatibility` field is for this: "Needs Python 3 and the ability to run scripts." An agent or a person can read it before using the skill. It has a limit of 500 characters.
2. **Give a fallback.** Write what to do when a need is missing: "If you cannot run scripts, add the numbers by hand, one category at a time, and check the total." The skill then degrades, instead of failing.
3. **Describe actions, not one agent's tool names.** "Read the file" works everywhere. A name such as `WebFetch` or `Bash(` may exist in only some agents.
4. **Keep paths inside the skill folder.** A path like `/Users/maria/notes.txt` exists on one computer only.

### Do not lean on `allowed-tools`
`allowed-tools` is experimental. It is one line of text with spaces between names, not a list, and it names tools that other agents may not have. Use it if you must, but never let your skill depend on it.

### Check, then test
A checker can find the first, third and fourth habits, and can see if a script exists without a fallback. It cannot prove that the fallback works. For that, you run the skill in an agent that really cannot run scripts, and look at the answer.

### Before the code
Teacher note: Ask this one question and wait: "A skill runs a Python script. In an agent that cannot run scripts, what two things can you add so the skill still works?" A good answer: Say in the compatibility field that it needs scripts, and add a fallback step in the body that says how to do the work by hand. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Needs, fallbacks, and an agent that can do less
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(7) once). New files: src/skillkit/capabilities.py, portable.py, scripts/portability_report.py, scripts/no_scripts_demo.py, tests/test_portable.py and examples/portability/expense-strict/. Changed: skill_agent.py (it only offers the tools the agent can use) and skills/expense-report/SKILL.md (it now has a fallback and a compatibility note). Now run the portability report on the learner's OWN skill with them, and fix what it says: add or correct `compatibility`, add a fallback step if the skill uses a script, and remove any tool name or computer path. Point at: `needs`, `report`, `fit` in portable.py, and `tools_for` in capabilities.py (the model is given only the tools the agent can really do). Run one command at a time and wait for the learner's report: `python scripts/portability_report.py examples/portability/expense-strict`, then `python scripts/portability_report.py skills/expense-report`, then `python -m unittest discover -s tests`, then `python scripts/no_scripts_demo.py` (real model calls). For the demo, ask them to read the two answers and say if each contains 473.50. Never say the fallback worked until they report it, and say that one run is a small sample.

Your teacher builds a portability checker, an agent that can do less, and a skill with a fallback.

### What the code adds
- `capabilities.py` describes an agent with three yes-or-no questions, and gives the model only the tools that agent can really use.
- `portable.py` finds what a skill needs (`needs`), warns about missing notes and fallbacks (`report`), and predicts what happens in a weaker agent (`fit`): "will fail" or "degrades".
- The `expense-report` skill now has a fallback step and a compatibility note. `examples/portability/expense-strict/` is the old version, with no fallback, for comparison.
- `skill_agent.py` takes a `capabilities` option.
- `scripts/no_scripts_demo.py` runs the strict and the real version in an agent that cannot run scripts.

Run these in `my-skills`, one at a time:

    python scripts/portability_report.py examples/portability/expense-strict

    python scripts/portability_report.py skills/expense-report

    python -m unittest discover -s tests

    python scripts/no_scripts_demo.py

The last one makes real model calls. The right overall total is 473.50. Does each answer contain it?

## Step 3: Break it
Teacher note: One experiment at a time. Put the files back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, ask your teacher to delete the fallback step from `skills/expense-report/SKILL.md`, then run the portability report again. What does the checker say now? Put the fallback back.

Second, ask your teacher to add the text "Use WebFetch to download the file." to the body of the expense skill, and run the report. Why is a tool name a risk? Remove it again.

Third, run the demo a second time. Did the strict version give the same answer as before? A model that cannot follow the rule has to choose between breaking the rule and making something up.

### Before you go on
Your skills now work in agents that can do less. All the skills so far were yours. But the best skills often come from other people, and a skill from someone else is instructions plus programs that your agent will follow. The last lesson is about trust: "Trust, Sharing and Your Own Tool".
