# Lesson 3: Write Code, Not Calls

Goal: Give your agent one tool, execute_code, and let the model write a short program that does the whole job.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "A Safe Room for Code". Its goal, in the lesson's own words, is: "Run the model's code in its own process with limits, so a bug or a trick cannot hurt your computer or reach your secrets." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: One tool that runs a program
Teacher note: Start with the picture of a new coworker and a list of functions. Explain the four parts one at a time. Keep it short. End with the question note.

Say you hire a new coworker and you want an answer from the shop data. You can do it in two ways. You can stand next to them and say, one step at a time, "open page 1", "now page 2", "now add this up". Or you can hand them a short list of the functions they may use, and say: "Write me a small script, run it, and tell me what it printed."

The second way is Code Mode. The first way is what you measured in the last lesson.

### One tool: execute_code
The model gets only one tool, named `execute_code`. It takes one argument: the Python code to run. That is all. The six shop tools are not tools for the model anymore. They are plain functions that the code can call.

### The manual
The model needs to know which functions exist. So we put a short manual in the prompt: one line with the name and the arguments of each function, and a sentence on what it returns. It is the same information as before, written as code, which is the language the model will write.

### Print is the way out
The program runs, but the model does not see inside it. **The model sees only what the program prints.** So the model has to decide what is worth printing. A good program reads all 120 orders and prints three lines. A careless program prints the whole list and brings back the problem you just measured. The rules in the prompt say this plainly: do all the work in code, and print only the few values you need.

### When the code fails
Models write code that fails sometimes. A name is wrong, a key is missing. This is fine. The error message is sent back as the result, the model reads it, fixes its code and runs again. The loop is the same one you know: ask, run, read the result, repeat, until the model answers in plain text.

### Before the code
Teacher note: Ask this one question and wait: "In Code Mode, the program reads 120 orders. How many of those orders does the model see, and what decides that?" A good answer: Only what the program prints. The model sees the printed lines, not the 120 orders, and the model chose what to print when it wrote the code. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Run the program the model writes
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(3) once). New files: src/codemode/runner.py, code_mode.py, scripts/code.py and scripts/hang_demo.py. Keep the learner's own pretend world from "The Cost of One-by-One Tool Calls": rewrite the manual text `API_TEXT` in code_mode.py for the learner's six functions. Point at four things: `API_TEXT` (the manual), `SYSTEM` (the rules, especially "print only the few values you need"), `run_code` in runner.py (only a short list of built-in names is allowed, and only a few modules can be imported), and the line `output = runner.run_code(code, counted)` (the printed text is what goes back to the model). Give the command `python scripts/code.py`. The script prints each piece of code the model wrote, and what it printed. Read that code together with the learner, line by line, in simple words. Then ask them to compare with the numbers from "The Cost of One-by-One Tool Calls": model rounds, tool calls, tokens sent, and whether the answer is correct. Never say the new run is better until they report the numbers. If it is not better, say honestly that models vary and that Step 3 shows why.

Your teacher adds the code runner and the Code Mode loop.

### What the code adds
- `runner.py` runs a piece of Python and returns what it printed. Only a short list of built-in names is allowed (such as `len`, `sum`, `sorted`), and only a few modules can be imported, such as `json` and `math`. Errors become a short text for the model.
- `code_mode.py` has the manual, the rules, and the one tool `execute_code`. The loop is almost the same as in "The Cost of One-by-One Tool Calls", but the tool result is now the printed text.
- `scripts/code.py` runs a task in Code Mode and prints the code the model wrote.

Run this in `my-codemode`:

    python scripts/code.py

Read the code the model wrote. It should loop over the pages, keep the cancelled orders, add up the totals, and print a few lines. Then look at the last line of numbers and compare it with the one you wrote down in "The Cost of One-by-One Tool Calls".

One honest warning: this version runs the model's code inside your own program. We hide dangerous names, but that is a weak wall. The next lesson builds a real one.

## Step 3: Break it
Teacher note: Give the experiments one at a time and put the code back after each one. The third one will hang the learner's terminal: tell them first that they will press Ctrl+C. Let them report what they saw before you explain.

Try these one at a time and put everything back after each one.

First, run `python scripts/code.py 2` and `python scripts/code.py 3`. Read the code the model wrote each time. Is it always the same shape?

Second, ask your teacher to delete the rule "Never print whole lists" from `SYSTEM` and run the first task again. What happens to the tokens sent? The model decides what to print, and the rules guide it.

Third, run `python scripts/hang_demo.py`. It runs code with a loop that never ends. Your terminal will hang. Press Ctrl+C to stop it. Imagine this happening on a server that serves many people. A model can write such a loop by mistake, and nothing in this lesson's runner can stop it.

### Before you go on
Code Mode works, and it needs far fewer trips to the model. But you just saw the danger: the code runs inside your own program. It can hang, it can eat all your memory, and clever code might find a way to your files or your key. The next lesson builds a safe room for it: "A Safe Room for Code".
