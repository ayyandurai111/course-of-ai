# Lesson 6: Same Skill, Different Models

Goal: Run the same skills on more than one model, and see where they differ.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Portability". Its goal, in the lesson's own words, is: "Make a skill work in agents that can do less, by saying what it needs and giving a fallback." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Why one skill can work on one model and fail on another
Teacher note: Tell the story, then explain the three places where models differ, then how to compare them fairly. Be honest that the sources for the details are blogs and docs, and that your own test is the real evidence. End with the question note.

A developer writes a skill and tests it on one model. It works every time. A colleague uses the same skill with another model, and it never loads. A third person finds that the skill loads, but the model skips the script and adds the numbers by itself, and gets one wrong. Nobody changed the skill.

A skill is only text. It does nothing by itself. It works only if the model reads it and acts on it, and models are not the same.

### Where models differ
- **Choosing.** Does the model pick your skill from the short description? Different models make different choices for the same request.
- **Following.** After loading the skill, does the model follow the steps, use the format, and respect the gotchas?
- **Using tools.** Does it call `load_skill`, `read_resource` and `run_script` correctly, with the right arguments? Some models are better at this than others.

The same difference exists between agents. Every agent that reads skills handles the name, the description and the body, but they may not support the same optional fields, or look in the same folders, or ask for the same approvals. So you test the skills you care about in each agent and model you plan to support.

### Compare fairly
- Use the **same requests and the same skills** for every model.
- Score with **plain code, not with a model.** Did it load the right skill? Did it run the script? Is the right number in the answer?
- Keep the settings the same. A model can have its own special options, such as a thinking mode. For a fair comparison, send the same simple request to each one.
- **Run it more than once.** One run is a clue, not a proof.
- Model names change often. Pick current ones from https://build.nvidia.com.

### What you do with the result
If a model misses, you have two choices. You can make the skill clearer, for example a better description. Or you can accept that this model is not a good fit for this job. Either way, you now know, instead of finding out from a user.

### Before the code
Teacher note: Ask this one question and wait: "Why can the same skill work on one model and fail on another?" A good answer: A skill is only text. Each model reads the descriptions and chooses differently, follows the steps differently, and uses the tools differently. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Compare models
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(6) once). New files: src/skillkit/models.py, compare.py, scripts/compare_models.py, tests/test_compare.py and evals/tasks.json. Also add two tasks of the learner's own world to evals/tasks.json (one that should load their skill, one that should not), with the text the right answer must contain, written by plain code or by hand, never by a model. The model names in models.py are only a starting point: if one is refused, help the learner choose a current one from https://build.nvidia.com and set SKILLKIT_MODELS in .env. Point at: `trigger_scores` (part 1), `check_run` (part 2, scored by plain code), and the line in `agent_checks` that catches an error so one broken model does not lose the others. Run one command at a time and wait for the learner's report: `python -m unittest discover -s tests`, then `python scripts/compare_models.py` (real model calls, a few minutes; if it hits the rate limit they wait a minute and run again). When the table appears, read it together, row by row. Never say one model is better before the learner reads out the numbers, and say clearly that one run is a small sample.

Your teacher builds the comparison: the same requests and tasks, run on each model, scored by plain code.

### What the code adds
- `models.py` lists the models to compare. You can change them with `SKILLKIT_MODELS` in `.env`.
- `compare.py` has two parts. `trigger_scores` asks each model which skill fits each request. `agent_checks` runs the skill agent on each task, and `check_run` scores it: did it load the right skill, did it run the script when it should, and does the answer have what it must?
- `evals/tasks.json` has three tasks: an expense report, a meeting summary, and a question that needs no skill.
- `scripts/compare_models.py` prints both parts for each model and saves `results.json`.

Run these in `my-skills`, one at a time:

    python -m unittest discover -s tests

    python scripts/compare_models.py

Read part 1 first: how many requests did each model get right? Then part 2: for each task, "skill", "script" and "answer" say yes or NO.

## Step 3: Break it
Teacher note: One experiment at a time. Put the files back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, run `python scripts/compare_models.py` a second time with no changes. Did any yes turn into NO, or the other way round? What does that tell you about one run?

Second, find a third model on https://build.nvidia.com that can call tools, add its name to `SKILLKIT_MODELS` in your `.env` file, and run the comparison again. Does it behave like the first two?

Third, find a NO in the table. Ask your teacher to read the full run for that task. Is the problem in the description, in the body, or in the model? What would you change first?

### Before you go on
You now know where a skill works and where it fails. Some failures are not about the model at all. They come from the agent: it cannot run scripts, or it has no access to a tool the skill names. The next lesson is about making a skill work when the agent can do less: "Portability".
