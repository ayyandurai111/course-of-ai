# Lesson 2: The Anatomy of a Skill

Goal: Read and check a skill folder: the SKILL.md file, its two required fields, and the folders around it.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Descriptions That Trigger". Its goal, in the lesson's own words, is: "Write a description that makes the model pick your skill at the right time, and test it with real requests." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: A folder, a file, and a few rules
Teacher note: Tell the story first, in your own words. Then explain the file, the fields and the folders one at a time. Keep every sentence short. When the learner has the idea, end with the question note.

A developer writes a skill and puts it in her agent's skills folder. Nothing happens. The agent never uses it, and there is no error. After an hour she finds the problem: the file is named `skill.md` with a small letter. Another developer has a different problem: his folder is named `pdf-tools`, but inside the file the name says `PDF_Tools`. Some agents quietly skip a skill like that.

A skill is simple, but the rules are strict, and a broken skill often fails silently. So the first thing we build is a checker.

### The folder
A skill is a folder. Inside is one required file, named exactly `SKILL.md`. Next to it you can add three optional folders:
- `scripts/` for small programs the skill can run,
- `references/` for longer notes the skill can read when needed,
- `assets/` for templates and other files.

### The file
`SKILL.md` has two parts. At the top, between two lines that say `---`, is the **frontmatter**: a few settings. Below it is the **body**: your instructions, in plain text.

### The two required fields
- **name:** at most 64 characters, only lowercase letters, digits and hyphens, no hyphen at the start or the end, and no two hyphens in a row. It must match the name of the folder.
- **description:** at most 1,024 characters. It says what the skill does and when to use it.

### The optional fields
- `license` says how others may use the skill.
- `compatibility` says what the skill needs, such as a program or a network. It has a limit of 500 characters.
- `metadata` is a small map for anything else, such as an author or a version.
- `allowed-tools` is a list of tools the skill may use, written as one line of text with spaces between the names. It is experimental, and agents treat it differently.

Specs change, so when you build something real, read the current version at agentskills.io. A reference checker from the same project can validate a skill too.

### Check early
A checker that runs in a second saves you the hour that the first developer lost. Your checker reads the file, applies these rules, and says each problem in plain words: an **error** means the skill is broken, and a **warning** means it works but is weak.

### Before the code
Teacher note: Ask this one question and wait: "A folder called pdf-tools has a SKILL.md whose name field says PDF_Tools. Will it work? What is wrong?" A good answer: No. The name may use only lowercase letters, digits and single hyphens, and it must match the folder name, so it should be pdf-tools. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Build the checker
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(2) once). New files: src/skillkit/parser.py, validate.py, scripts/check_skill.py, tests/test_validate.py, skills/meeting-notes/SKILL.md and three broken examples under examples/broken/. The meeting-notes skill is only an example. Also help the learner start THEIR OWN skill: make a folder `skills/<their-skill-name>` (a name that follows the rules) with a small SKILL.md: a name, a one-line description that says what it does and when to use it, and three short lines of body. Keep it small, it grows in the next lessons. Check it with the checker and fix what it says. Point at: `parse_frontmatter` (a tiny reader of our own, so they can see how it works), `NAME_RULE`, and the list of limits at the top of validate.py. Run the commands one at a time and wait for the learner's report each time: `python scripts/check_skill.py --all examples/broken`, `python scripts/check_skill.py skills/meeting-notes`, `python -m unittest discover -s tests`, then the checker on the learner's own skill. Never say a check passed until the learner tells you what they saw.

Your teacher builds a small reader for SKILL.md files and a checker, and writes a first skill of your own.

### What the code adds
- `parser.py` splits a SKILL.md into its frontmatter and its body. It is a tiny reader of our own that understands only the shapes a skill needs.
- `validate.py` checks the rules above and returns errors and warnings.
- `scripts/check_skill.py` runs the checker on one skill, or on every skill inside a folder.
- `skills/meeting-notes/` is a small example skill. `examples/broken/` holds three skills that are broken on purpose.
- Your own first skill, in `skills/`.

Run these in `my-skills`, one at a time:

    python scripts/check_skill.py --all examples/broken

It checks the three broken skills. Each one should fail for a different reason. Read what the checker says.

    python scripts/check_skill.py skills/meeting-notes

This one should say OK.

    python -m unittest discover -s tests

These tests check the reader and the rules. They should all pass.

## Step 3: Break it
Teacher note: One experiment at a time. Put the files back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, fix the three broken skills one by one, and check each one again after each fix. Which error was the easiest to fix? Which was the easiest to miss by eye?

Second, ask your teacher to change the name of the meeting-notes skill to a name with 65 characters and check it. What does the checker say?

Third, ask your teacher to add a field called `colour: red` to the frontmatter of your own skill and check it. It is not an error. Why is it only a warning? (Some agents ignore fields they do not know, and some may refuse the skill.)

### Before you go on
Your skills now follow the format. But a skill that follows the format can still be useless, because the agent has to decide to use it, and it decides by reading one thing: the description. That is the next lesson, "Descriptions That Trigger".
