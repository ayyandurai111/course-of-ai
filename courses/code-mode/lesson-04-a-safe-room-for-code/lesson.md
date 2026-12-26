# Lesson 4: A Safe Room for Code

Goal: Run the model's code in its own process with limits, so a bug or a trick cannot hurt your computer or reach your secrets.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Tools as a Typed API". Its goal, in the lesson's own words, is: "Write each tool once, make the model's manual from it, and use tools from an MCP server." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Why model-written code needs a room of its own
Teacher note: Tell the story first and ask the learner nothing until the end. Then explain the four dangers, the layers, and the honest limit. Keep it calm: this is engineering, not fear.

A team lets its agent run code on a laptop. On the same laptop there is a file named `.env` with the team's API key. One day a customer note, read by the agent, contains a line that looks like an instruction. The model writes code that prints the settings of the computer. If the code runs in the same program as the agent, the key is right there, in the environment.

Nobody was hacked by a genius. A program that was allowed to do too much met a text that asked for too much.

### Four ways code can hurt
- **It never ends.** A loop with no exit, and your agent hangs.
- **It eats memory.** One line can ask for ten billion characters.
- **It reads what it should not.** Files, your key, other programs.
- **It reaches out.** It opens a network connection, or starts another program.

### The layers
No single wall is enough, so we build several, from the outside in.
1. **A separate process.** The code runs in its own program. It cannot touch the variables of your agent.
2. **An empty world.** The new process gets an empty environment and an empty temporary folder. Your key is not in its world.
3. **Limits.** A time limit, a memory limit, a limit on how many tools the code may call, and a limit on how much it may print.
4. **Walls inside.** Only a short list of built-in names, only a few modules, and an **audit hook**: Python itself reports every file open, network connection and new program, and the hook says no.

### The tools stay outside
Here is the key idea. The shop tools do **not** run in the sandbox. The code in the sandbox only asks: "please call `get_customer` with 100". Your agent, outside, runs the tool and sends back the answer. **The code gets answers, never power.** That is also where secrets and real permissions stay.

### An honest limit
This sandbox is good for learning and for code written by a model that is not trying to attack you. It is not a replacement for a container, a virtual machine, or a service built for running untrusted code. If the code might be hostile, use one of those. Real products do, and they often combine them with the same ideas you see here.

### Before the code
Teacher note: Ask this one question and wait: "Why do the shop tools run in your own program and not inside the sandbox?" A good answer: Because the sandbox must have no power and no secrets. The code only asks, and the program outside runs the tool and decides. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Build the sandbox
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(4) once). New files: src/codemode/sandbox.py, sandbox_child.py, scripts/sandbox_demo.py and tests/test_sandbox.py. Changed: code_mode.py now calls `sandbox.run`. Removed: runner.py and scripts/hang_demo.py (tell the learner they are gone and why). Point at: the message rules at the top of sandbox_child.py, `safe_env()` (empty environment), the `deadline` loop in `run`, the audit hook `audit` in the child, and the line where the parent runs the tool and sends the answer back. Give the commands one at a time and wait for the learner's report each time: first `python scripts/sandbox_demo.py` (no model, no cost), read the five results together, then `python -m unittest discover -s tests`, then `python scripts/code.py`. Never say a test passed until the learner reports what they saw.

Your teacher builds the sandbox in two files: `sandbox.py` runs in your agent, and `sandbox_child.py` is the program that runs the model's code.

### How they talk
The two programs talk with one JSON message per line. The agent sends the code and the names of the tools. The sandbox sends "I want to call this tool with these arguments". The agent runs the tool and sends back the result. At the end the sandbox sends what the code printed.

Run these in `my-codemode`, one at a time:

    python scripts/sandbox_demo.py

It runs five small pieces of code with no model and no cost. You should see a normal one work, an attempt to read a secret fail, an attempt to read a file fail, a loop that never ends stopped after 2 seconds, and a memory grab fail.

    python -m unittest discover -s tests

This runs seven tests of the walls. They should all pass.

    python scripts/code.py

This is the Code Mode agent again, now using the sandbox.

## Step 3: Break it
Teacher note: One experiment at a time. Put the code back after each one. Let the learner report what they saw before you explain it. Do not hint at the result first.

Try these one at a time and put everything back after each one.

First, ask your teacher to add a sixth case to the demo: code that calls `list_products()` 100 times in a loop, run with `max_calls=5`. What does the code get back after the fifth call? A runaway loop of tool calls is another way code can hurt, and this limit stops it.

Second, ask your teacher to add `"os"` to the list of allowed modules in `sandbox_child.py`, and run the demo. Case 2 now gets further, but your secret still does not show. Why? (The sandbox has an empty environment. This is a second layer doing its job.)

Third, look at the test named `test_files_are_blocked_even_by_a_trick`. It reaches the real `open` through a module that was allowed. Run the tests again and see that the audit hook still stops it. Why is a hook inside Python harder to get around than hiding names?

### Before you go on
You now have a safe room, and the model can use it. But look at your tools: each one is written three times. There is the function, the schema for normal tool calling, and the manual text you wrote by hand. They can drift apart. And so far all the tools are your own. What if the tools live in an MCP server that someone else wrote? That is the next lesson, "Tools as a Typed API".
