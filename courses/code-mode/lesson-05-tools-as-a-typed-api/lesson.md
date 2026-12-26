# Lesson 5: Tools as a Typed API

Goal: Write each tool once, make the model's manual from it, and use tools from an MCP server.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Find Tools and Trim Results". Its goal, in the lesson's own words, is: "Let the code look tools up, and keep big results out of the model's context." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Write each tool once
Teacher note: Start with the story of the three copies. Then explain the registry in simple words, then the MCP part. Keep the MCP part short: the learner may know it from another course, so explain it in two or three plain sentences without any label, and move on to why it matters here.

A developer adds a new tool, `get_stock`. She writes the function. Then she writes the schema for normal tool calling. Then she writes the line of the manual for Code Mode. Three copies of one idea. A month later someone changes the function so that it needs a second argument. The schema is updated. The manual is not. Now the model writes code that calls the function the old way, and it fails in a way that is hard to see.

### One description, two outputs
Python functions already say a lot: the name, the arguments, their types, the default values and the docstring. A **registry** reads all of that once and builds a `Tool` object. From the Tool we make two things:
- the **schema**, which the model service wants for normal tool calling, and
- the **stub**, a function signature with a one-line explanation, which is what the model reads in Code Mode.

**Write the function once, and make everything else from it.**

A stub looks like this: `def get_customer(customer_id: int) -> dict:` followed by the docstring. To the model it is a typed API, like the documentation a person would read before using a library.

### Tools from an MCP server
Not every tool is your own function. The Model Context Protocol, or MCP, is a standard way for a program to offer tools to any agent. Your agent starts the server, asks it for its list of tools, and calls them. In this lesson the shop tools are also offered by a small MCP server.

The bridge in the middle takes each MCP tool and turns it into a Tool in the same registry, with a plain Python function that calls the server. After that, the sandbox and the model cannot tell where a tool lives. **Code Mode does not care where a tool comes from.**

There is one detail. The MCP client is built for async code, and the sandbox waits for answers in normal blocking code. So the model call and the sandbox run in a worker thread, and the MCP client stays in the main loop and answers the thread's requests.

### Before the code
Teacher note: Ask this one question and wait: "From one tool definition we make two things. What are they, and who reads each one?" A good answer: The schema, which the model service reads for normal tool calling, and the stub (the manual text), which the model reads in the prompt in Code Mode. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on. (If unlock_code fails, call check_answer instead.)

## Step 2: One registry, and an MCP server
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(5) once). New files: src/codemode/registry.py, mcp_server.py, mcp_bridge.py, scripts/show_manual.py, scripts/code_mcp.py and tests/test_registry.py. Changed: code_mode.py (the manual is now made by `registry.manual()`), requirements.txt and pyproject.toml (they now list `mcp`). Keep the learner's own pretend world from Lesson 2: the MCP server must offer the learner's six tools, not the shop's. Point at: `from_function` (it reads the signature and the docstring), `Tool.stub` and `Tool.openai_schema`, `as_json` in mcp_server.py (a ValueError becomes a ToolError, so the model sees the hint), and `_make_function` in mcp_bridge.py (the call is sent to the main loop). Run the commands one at a time and wait for the learner's report each time: `pip install -r requirements.txt`, `python scripts/show_manual.py`, `python -m unittest discover -s tests`, then `python scripts/code_mcp.py 1`. Never say a test passed or a run worked until the learner tells you what they saw.

Your teacher builds the registry and the MCP bridge.

### What the code adds
- `registry.py` has `Tool`, `from_function` and `Registry`. A registry gives you `manual()` for Code Mode, `openai_tools()` for normal calling, and `functions()` for the sandbox.
- `mcp_server.py` is a small MCP server with the six shop tools. You can start it by hand with `python -m codemode.mcp_server`.
- `mcp_bridge.py` connects to a server, lists its tools and wraps each one as a Tool.
- `code_mode.py` now builds its manual from a registry, so a new tool needs no extra text.

Run these in `my-codemode`, one at a time:

    pip install -r requirements.txt
    python scripts/show_manual.py

This prints the manual the model reads, and compares its size with the same tools in the normal schema format.

    python -m unittest discover -s tests

This runs the earlier sandbox tests and the new ones, including one that starts the MCP server and calls its tools from inside the sandbox.

    python scripts/code_mcp.py 1

This is Code Mode on top of the MCP server. It prints the tools it found, then the code the model wrote, then the answer.

## Step 3: Break it
Teacher note: One experiment at a time. Put the code back after each one. Let the learner report what they saw before you explain it.

Try these one at a time and put everything back after each one.

First, ask your teacher to add a seventh tool, a plain function with type hints and a docstring, to `tools.py` and to `FUNCTIONS`. Run `python scripts/show_manual.py`. Did you have to write any manual text?

Second, ask your teacher to remove the type hint from one argument and run `show_manual.py` again. What type does the stub show now? Why do type hints matter to the model?

Third, ask your teacher to make a docstring vague, for example just "Gets data". Run `python scripts/code.py` on a question that needs that tool. Does the model use it well? The docstring is the only help the model gets.

### Before you go on
Now the agent has a clean way to hold six tools, from any place. A real shop has dozens. If the manual lists every one of them, you pay for a long list on every run, even when the question needs two tools. And some results are still huge. The next lesson fixes both: "Find Tools and Trim Results".
