# Lesson 6: Find Tools and Trim Results

Goal: Let the code look tools up, and keep big results out of the model's context.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Approvals and Attacks". Its goal, in the lesson's own words, is: "Put a person in front of every action that changes something, and defend against bad text inside tool results." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Too many tools, too many results
Teacher note: Tell the story, then explain the two fixes. Be honest about the trade: a smaller start costs an extra step. End with the question note.

A team's agent has fifty tools for billing, orders, stock, shipping and reviews. Every time a user says "hello", the prompt already holds fifty descriptions. The user asks about one order. The agent uses two tools. The other forty-eight descriptions were paid for, again and again, for nothing.

At the same time, one tool returns a list of three thousand rows, and the code prints it, because printing is easy.

Two problems, and the same idea fixes both: **the model should see only what it needs.**

### Fix 1: look tools up
Instead of the full manual, the prompt holds only the list of tool names and two helper functions:
- `search_tools("stock")` returns a short list of tools whose name or description has that word, each with a one-line summary.
- `describe_tool("get_stock")` returns the full manual entry of one tool.

The model first asks the code to look things up, prints the answer, and then calls the tool it found. The same idea is used by some Code Mode servers at the time of writing: a small fixed set of tools that search for an API and run code, so the prompt stays the same size however big the API is.

### The trade
Nothing is free. The model now needs at least one extra step to look a tool up. With six tools, that is a waste. With fifty, it saves a lot. **Lookup pays when the list of tools is long.**

### Fix 2: trim the results
The code reads everything, but the model sees only what is printed. Good habits for the model, written in the rules:
- print counts, totals and the first few items, not the whole list;
- filter first, then print;
- when you must show many items, show a few and say how many there are.

And one hard stop for the times when it forgets: the sandbox cuts any output longer than 4,000 characters and says how many characters were cut. So a mistake costs a short, clear message, not a flood.

### Before the code
Teacher note: Ask this one question and wait: "When the prompt lists only tool names and the code looks up the rest, what do you gain and what do you pay?" A good answer: A smaller prompt on every run. But there is at least one extra step to look up a tool, so it pays only when there are many tools. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: Lookup and a bigger shop
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(6) once). New files: src/codemode/tools_more.py, discovery.py, scripts/compare_prompts.py, scripts/code_lean.py and tests/test_discovery.py. Changed: code_mode.py (it now has a `lean` option and uses all fourteen tools). Keep the learner's own pretend world: write eight more small read tools for the learner's goal (counts, a filter by status, a search by text, a lookup by one id, and so on), in the same style. Point at: `add_discovery` (two helper functions added next to the real tools), `lean_manual` (only the names plus the two helpers), and `MAX_OUTPUT` in sandbox.py (the hard stop). Run one command at a time and wait for the learner's report: `python -m unittest discover -s tests`, then `python scripts/compare_prompts.py` (a few cheap model calls), then `python scripts/code_lean.py 2`. For compare_prompts, ask the learner to read the four numbers aloud and tell you which one is smallest. Never state the numbers yourself and never say the saving is big or small before they report.

Your teacher adds eight more tools, so the shop has fourteen, and adds the lookup helpers.

### What the code adds
- `tools_more.py` has eight more read tools (stock, shipping, reviews, a search by name and so on).
- `discovery.py` makes the full registry of fourteen tools, adds `search_tools` and `describe_tool`, and writes the short manual used in lean mode.
- `code_mode.py` can now run with `lean=True`.
- `scripts/compare_prompts.py` measures how big the prompt is before any work starts, in four setups. The numbers come from the model service.

Run these in `my-codemode`, one at a time:

    python -m unittest discover -s tests

    python scripts/compare_prompts.py

It prints four sizes: no tools, all fourteen tools in normal calling, Code Mode with the full manual, and Code Mode with lookup. With only fourteen tools the difference may be small. That is the honest part of this lesson.

    python scripts/code_lean.py 2

Watch the code the model writes. The first thing it does should be a lookup.

## Step 3: Break it
Teacher note: One experiment at a time. Put the code back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, ask your teacher to change `found[:8]` to `found[:1]` in `search_tools`. Run `python scripts/code_lean.py 2` again. What happens when the search shows only one tool?

Second, ask your teacher to change `MAX_OUTPUT` in `sandbox.py` from 4000 to 300. Run `python scripts/code.py 1` and look for the line that says how many characters were cut. What does the model do when its output is cut?

Third, ask your teacher to remove the rule "Never print whole lists" and run the first task. Compare the tokens sent. This is the cost of an untrimmed result.

### Before you go on
Your agent can now find any tool, and it keeps results small. So far all tools only read. A real agent also needs tools that change things: give a refund, send a message. And code is fast. A loop can do a hundred bad things in a second. The next lesson is about keeping a person in charge: "Approvals and Attacks".
