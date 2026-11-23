# Lesson 7: Prompt Engineering for Agents

Goal: write instructions an agent follows well, and keep them healthy over months.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Memory and State". Its goal, in the lesson's own words, is: "give the agent a memory that survives after a run ends, and learn what to remember and what to forget." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The junk drawer
Teacher note: Tell the story, then ask what the learner would do with this prompt.

Say a developer fixes her agent one failure at a time. Each time it does something wrong, she adds a rule to the system prompt. "Never read more than three files." Later: "Always read every file that could matter." Then: "Keep answers very short." And later: "Always explain your reasoning in full."

After a month the prompt has sixty rules. Some clash. The agent behaves in odd ways, and she cannot tell which rule causes which behavior. Her prompt has become a junk drawer. This lesson is about writing instructions well, and keeping them in good shape.

### An agent reads many prompts
When people say "the prompt" they usually mean the system prompt, the standing instructions at the start of every call. But your agent reads several pieces of writing that you made: the system prompt, the goal, the description of every tool ("Tool Design"), the tasks you hand to helper agents ("Multi-Agent"), and the notes it loads from memory. The habits here apply to all of them.

Prompts for an agent differ from prompts for a chat. The agent reads its prompt again on every step, so every extra line costs tokens. The prompt must guide many choices over many steps, not one answer. And it must work when something surprising happens, because a long run always meets surprises.

A good agent prompt has a few parts: a **role** (what the agent is for, in one sentence), **how to work** (how to approach a task and what to do when unsure), a few **rules, each with a reason**, the **answer format** (length, tone, shape), and two or three short **examples** that differ from each other.

### Be clear, say why, say what to do
Write the prompt so that a smart colleague who knows nothing about your project could follow it. Anthropic's prompting guide suggests this check: show your prompt to such a person, and if they would be confused, the model will be too.

Give the reason behind a rule. "Keep answers short." is weaker than "Keep answers under five lines, because the person reads them on a phone." When the model knows why, it can make good choices in cases you did not think of. A user asks for a long list? The model that knows about the phone screen might offer a short summary first.

Say what to do, not only what to avoid. "Do not use bullet points" points away from something; "Write in plain sentences, like a short email" describes the result you want. And be direct about actions: say "change this file", not "you could change this file". Some newer models follow your wording quite literally, so a polite hint may be treated as only a hint.

### Examples, shape and the right height
**Examples** are one of your strongest tools. A few good ones teach format, tone and detail better than a paragraph of description. Anthropic's guide suggests three to five when consistency matters, wrapped in tags like `<example>` so they are not mistaken for instructions. But models copy details from examples, including accidental ones. If your only example is a long answer with bullet points, you will get long answers with bullet points. Make examples that differ from each other and look like typical cases.

**Shape.** A clear shape is easier for the model to read and for you to edit. Tags such as `<role>` and `<how_to_work>` help the model tell instructions from background and from the data it works on. They are not magic and the names are your choice, but be consistent. A short role sentence ("You help a person understand the files in this folder") focuses behavior better than a long list of traits.

**Height.** Anthropic's context engineering post describes a "right altitude". For advice about long files: "Be careful with files." is too high, because it assumes the model knows what you mean. A rule such as "If a file ends in .py and has more than 200 lines, read only its first 100 lines, unless..." is too low: brittle, and nobody wants to maintain it. "Read only what you need. Long files are cut off, so use search_text to find the part you want before you read the whole file." gives a principle and a hint, and leaves the model room to decide. Aim for that.

### Prompts depend on the model, and they are code
A prompt is written for a particular model, and providers publish different prompting guides for newer models. A rule that worked around one model's weakness may do nothing on the next one, or even cause problems. When you change models, test your prompt again ("Evaluation") and try removing rules. A good prompt is often shorter after a model upgrade.

Treat prompts like code. A prompt that matters should live in a file, under version control, not buried in a string. Change one thing at a time, and keep a short note for each change: what failed, what you changed, how you checked. For example: "v2: Added 'If you cannot find something, say so.' Why: the agent invented a file name on test 4. Check: ran the five questions again, test 4 passes." Every rule should be able to point to a failure it fixed. If it cannot, remove it. And do not tune your prompt until your own five test questions pass and then stop. Try new questions too.

### Before the prompt
Teacher note: Ask this one question and wait: "Which rule works better: "Do not write long answers", or "Keep answers under five lines, because people read them on a phone"? Why?" A good answer: The second one. It says what to do and gives a reason, so the model can handle cases you did not think of. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(7) once). New: prompts/system.md, prompts/junk.md and src/minihar/prompts.py (the prompt folder `prompts/` stays at the project root, because it holds text, not code). Settings: src/minihar/config.py gets PROMPTS_DIR and PROMPT_PATH, and src/minihar/loop.py now asks prompts.py for the text. Show prompts/system.md and prompts/junk.md, then src/minihar/prompts.py (load_system) and the MINIHAR_PROMPT variable in config.py. Ask the learner which prompt they think will work better, then let them compare. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The system prompt now lives in `prompts/system.md`. A second file, `prompts/junk.md`, is the junk-drawer prompt from the story. The environment variable `MINIHAR_PROMPT` lets you switch files without editing code.

    python scripts/run.py "Which Python file in the workspace folder is the longest?"
    MINIHAR_PROMPT=prompts/junk.md python scripts/run.py "Which Python file in the workspace folder is the longest?"

On Windows, set the variable on its own line first: `set MINIHAR_PROMPT=prompts/junk.md`. Look at the number of steps, the token counts and the answers. Which prompt made the agent more confident? Which one made it look in the right places? Results can differ from run to run, so run each a few times. The right answer is `inventory.py`.

### Where the prompts live
Prompts are text that you read and edit, so they sit in a folder at the project root, `prompts/`, and not inside `src/`. The small code that loads them goes in `src/minihar/prompts.py`, and the loop asks it for the text. The path comes from `config.py`, and it is read from the project root, so `MINIHAR_PROMPT=prompts/junk.md` works the same from any folder.

New this lesson:
- `prompts/system.md` (the real system prompt, as a file you can read and edit)
- `prompts/junk.md` (the junk-drawer prompt from the story, to compare)
- `src/minihar/prompts.py` (loads the prompt text; other files import it)

## Step 3: Break it
Teacher note: One test at a time. Before the first test ask which of the two clashing rules the agent will follow. Before the third ask whether the agent will copy the shape of a very long example. Make each edit yourself, let the learner run it, and compare their guess with the result.

First, add two clashing rules to `prompts/system.md` (open the file; no code changes needed): "Always answer in one line" and "Always explain your reasoning in detail". Run a question and see what the agent does. When rules clash, the model must pick one, and you will not know which.

Second, replace the line about short answers with three "do not" rules: "Do not write long answers. Do not use lists. Do not explain." Compare the tone and the answers. Which version is easier to live with?

Third, replace the example with a very long answer that uses bullet points. Run the same question again. Does the agent copy the shape of your example?

### Before you go on
You now have a prompt that is clear, shaped, and kept in a file where you can change and test it. But a prompt only lasts for one run. Everything the agent learned, and everything you trimmed, disappears when the run ends, and the next run starts with an empty page. How do you make an agent remember across runs and across days? That is the next lesson, "Memory and State".

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which rule in your agent's prompt would you rewrite first, so that it says what to do and why?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
