# Lesson 4: Writing the Instructions

Goal: Write a short skill body with steps, a format and gotchas, and see what it changes in the answer.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Loading in Layers, and Scripts". Its goal, in the lesson's own words, is: "Load a skill in three levels, and let it read files and run small scripts safely." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Tell the model what it cannot guess
Teacher note: Start with the story. Then explain the three parts of a good body, and what to leave out. Keep it practical, with examples from the meeting-notes skill. End with the question note.

A team gives its agent a meeting transcript and asks for a summary. The summary is fine, but the next one has a different shape, and in the third one the agent writes "Owner: Marco" for a task that nobody took. The team writes a skill. This time the body says: "Be accurate. Be clear. Write high quality notes." The next summary looks the same as before.

Those words changed nothing, because the model already tries to be accurate and clear. A skill only helps with things the model cannot guess.

### What the model cannot guess
- **Your steps.** In what order do you work? "First read the whole text. Then list decisions. Then list action items."
- **Your format.** The exact shape of the answer. Show it, do not describe it.
- **Your gotchas.** The specific mistakes the model makes without being told. "Never invent an owner." This is often the most valuable part of a skill, because it comes from real failures.

### What to leave out
- Things the model already does, such as "write clearly".
- Vague words such as "as appropriate" or "use your judgment". Say what you mean.
- Long background that is only sometimes needed. That belongs in a separate file, which the next lesson shows.

### How long should it be?
A short body works best. The format recommends fewer than 500 lines and under 5,000 tokens, because once the skill is loaded, every line costs the model attention. A good rule is to be specific when a mistake is costly, such as a number format, and to leave freedom when many ways are fine.

### Measure the effect
How do you know the instructions help? Do the same task twice, once without the skill and once with it, and compare. We use a simple check: does the answer have all three sections? A plain checker cannot tell you if a summary is good, but it can tell you if the shape is right.

### Before the code
Teacher note: Ask this one question and wait: "Which belongs in a skill body: 'write clearly', or 'if the date was not said, write no date'? Why?" A good answer: The second one. The model already tries to write clearly, but it would not know your rule for a missing date. A skill should hold what the model cannot guess. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: A full skill, and a before and after
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(4) once). New files: src/skillkit/bodylint.py, run.py, scripts/compare_skill.py, tests/test_bodylint.py, samples/standup.txt. Changed: skills/meeting-notes/SKILL.md (now a full body with steps, a format and gotchas). Now do the same for the learner's OWN skill: ask them for two real examples of the job and two mistakes an agent would make, then write their skill body with numbered steps, a format block and a Gotchas section, and add a small sample file under samples/ for their job. Adapt compare_skill.py in their world: the same before and after, and a check for the sections THEIR format needs. Point at: the three parts of the meeting-notes body, `lint` in bodylint.py (hints, not rules), and `run_task` (the body goes into the system message only when a skill is given). Run one command at a time and wait for the learner's report: `python -m unittest discover -s tests`, then `python scripts/compare_skill.py`. Ask them to read both answers and say how many sections each had. Never say the skill helped until they report what they saw.

Your teacher writes a full skill body, a simple linter, and a script that does a task with and without the skill.

### What the code adds
- `skills/meeting-notes/SKILL.md` now has steps, a format, and gotchas.
- `samples/standup.txt` is a short, messy meeting transcript. It has a decision, a task with no owner, a vague idea, and an unanswered question.
- `bodylint.py` gives hints about a body: too long, no steps, no gotchas, no format example, vague phrases.
- `run.py` does a task, and puts the skill body in the system message when you ask for it.
- `scripts/compare_skill.py` does the task twice and counts the sections in each answer.

Run these in `my-skills`, one at a time:

    python -m unittest discover -s tests

    python scripts/compare_skill.py

It prints two answers. Count the sections in each, and look for the three gotchas: no invented owner, no "we should" as a decision, and "no date" for a missing date.

## Step 3: Break it
Teacher note: One experiment at a time. Put the files back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, ask your teacher to delete the Gotchas section from the meeting-notes skill and run `python scripts/compare_skill.py` again. Which mistake comes back?

Second, ask your teacher to replace the steps with the single line "Summarise the meeting well." and run it again. Does the shape of the answer change?

Third, ask your teacher to run the linter on your own skill. Which hint is true? Which one would you ignore, and why?

### Before you go on
All of this works by putting the whole body in front of the model at once. That is fine for one skill. With forty skills, it is a problem. A real agent loads a skill in levels, and a skill can also read files and run small programs. That is the next lesson: "Loading in Layers, and Scripts".
