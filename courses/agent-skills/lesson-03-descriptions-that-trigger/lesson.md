# Lesson 3: Descriptions That Trigger

Goal: Write a description that makes the model pick your skill at the right time, and test it with real requests.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Writing the Instructions". Its goal, in the lesson's own words, is: "Write a short skill body with steps, a format and gotchas, and see what it changes in the answer." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The description is the only thing the model sees
Teacher note: Tell the story, then explain what the model sees at the start, what makes a description good, and how to test one. End with the question note.

A team writes a skill for release notes. The instructions inside are excellent. But the description says only: "Helps with documents." A user asks, "Turn these commits into a changelog." The agent does not load the skill. It writes an ordinary changelog with its own habits, and nobody knows why the skill was ignored.

The skill was not bad. The agent never saw why it should open it.

### What the model sees at the start
At the start, the model does not see your instructions. It sees only the **name** and the **description** of each skill, one short entry for each. This is the first of three levels of loading, and the next lessons cover the others. When a request arrives, the model compares it with those short entries and decides whether to load a skill, and which one.

**The description is the only thing that decides if your skill is used.**

### What makes a good description
- **What it does.** Say the job in plain words: "Writes release notes from git commits or a list of changes."
- **When to use it.** Say the situations: "Use when the user wants release notes, a changelog, or a summary of what changed."
- **The words users really say.** Users say "changelog", "notes for customers", "what changed". Put those words in.
- **A clear edge.** Too broad, and the skill is loaded for jobs it cannot do. Too narrow, and it is skipped when it should help. And two skills with overlapping descriptions fight each other.

### Test a description, do not guess
You test a description with real requests. Write a few requests that should load the skill, and a few that should not. Show the model only the catalog and one request, ask which skill it would load, and count how often it is right. This is the same decision a real agent makes, so it is a fair test. A model can make a different choice each time, so one test is a clue, not a proof. We come back to this in "Same Skill, Different Models".

### Before the code
Teacher note: Ask this one question and wait: "Why is 'Helps with documents' a bad description? What would you add?" A good answer: It does not say what the skill does or when to use it, and it uses none of the words a user would say. Add the specific job and the situations. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: The catalog and the trigger test
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(3) once). New files: src/skillkit/catalog.py, trigger.py, scripts/trigger_test.py, tests/test_trigger.py, evals/triggers.json, skills/expense-report/SKILL.md, skills/release-notes/SKILL.md and examples/weak/helper/SKILL.md. Also make the learner's own skill part of the test: improve its description with them (what, when, real words), then add six requests to evals/triggers.json: three that should pick their skill and three that should not (use `"expect": "none"` or another skill's name). Point at: `catalog_text` (only name and description go in the prompt, not the body), `choose_skill` (the model sees the catalog and one request), and `parse_choice` (it forgives extra words and capital letters). Run one command at a time and wait for the learner's report: `python -m unittest discover -s tests`, then `python scripts/trigger_test.py`. Ask them to read out the final score and any line that says MISS. Never say the score is good or bad before they report it.

Your teacher builds the catalog, the trigger test, and a list of test requests.

### What the code adds
- `catalog.py` finds the skills in your skills folder, skips the ones with errors, and writes the short list the model sees.
- `trigger.py` asks the model which skill, if any, fits a request. It sees only the catalog.
- `evals/triggers.json` has eight requests and the skill each one should pick. Two of them should pick no skill at all.
- `scripts/trigger_test.py` runs every request and prints one line for each, then the score.
- Two more example skills, `expense-report` and `release-notes`, and a weak example skill called `helper`.

Run these in `my-skills`, one at a time:

    python -m unittest discover -s tests

    python scripts/trigger_test.py

Read each line. A line that starts with MISS shows what the model picked instead.

## Step 3: Break it
Teacher note: One experiment at a time. Put the files back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, run `python scripts/trigger_test.py examples/weak`. This adds the weak skill `helper` to the list. Did the score change? Which requests moved to the wrong skill?

Second, ask your teacher to rewrite the description of `helper` so that it is specific, and run the same command again. Did the misses go away?

Third, run the test twice with no changes at all. Is the score always the same? If it differs, what does that tell you about trusting a single run?

### Before you go on
The agent can now find your skill at the right time. But once it opens the skill, everything depends on what you wrote inside. Most skills disappoint here: they say "be helpful" and the model does what it would have done anyway. The next lesson is about writing the instructions: "Writing the Instructions".
