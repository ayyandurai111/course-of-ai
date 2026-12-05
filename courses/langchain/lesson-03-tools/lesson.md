# Lesson 3: Tools

Goal: give the model tools by writing them with the @tool decorator, then run one tool call by hand to see what an agent loop does.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Your First Agent". Its goal, in the lesson's own words, is: "build an agent with create_agent and watch it run the loop you did by hand." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The model cannot open files
Teacher note: Tell the story first. Then teach the names, parameters and the three-part idea (name, description, arguments) one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands where the model gets a tool's description, because the question is about it. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Try a small experiment. A developer asks a model: "Which file in my project is the longest?" The model answers with a confident guess: "Probably main.py, around 200 lines." It never opened a single file. A model only works with text. It cannot read a folder, run a program or open a web page. It can only write words.

A **tool** fixes this. A tool is a normal Python function that the model may ask your program to run. The model never runs anything itself. It writes a request ("please run list_files with path '.'"), your program runs the function, and the result goes back to the model as a message.

### Writing a tool: the @tool decorator
LangChain turns a function into a tool with the decorator `@tool`, imported from `langchain.tools`:

    @tool
    def read_file(path: str) -> str:
        """Read one text file and return its content."""

The model sees exactly three things about every tool, and nothing else:

- **The name.** It comes from the function name. You can choose another with `@tool("other_name")`.
- **The description.** It comes from the docstring (the text in triple quotes). You can also give it as `@tool(description="...")`. A tool without a description is an error: LangChain refuses to build it. This text is how the model decides when to use the tool, so write it for the model.
- **The arguments.** They come from the parameters and their type hints (`path: str`). A parameter with a default value, such as `path: str = "."`, is optional. For a richer description of the arguments you can pass `args_schema=` with a Pydantic class. The Structured Output lesson shows Pydantic.

The function's return value goes back to the model. Return short text. If a file is huge, cut it and say how much was cut. When something goes wrong in a known way (a wrong path), return a helpful message ("No file at 'x'. Files in '.': a.py, b.py") instead of crashing: the model can read the hint and try again.

### Looking at a tool, and running it yourself
A tool made with `@tool` is an object. These parts are useful:

- `tool.name`, `tool.description` and `tool.args` show what the model sees.
- `tool.invoke({"path": "notes.md"})` runs the tool yourself. The input is a dictionary with the argument names. This is exactly what an agent does later, and it also makes tools easy to test.

### Telling the model about the tools: bind_tools
A model does not know about your tools until you tell it. `model.bind_tools([tool_one, tool_two])` returns a new model that sends the tool definitions with every call. Keep the result: it is the model you call.

### The model's request: tool_calls
When the model wants a tool, its answer (an `AIMessage`) has an empty text and a list in `.tool_calls`. Each item is a dictionary with three keys:

- `name`: which tool
- `args`: a dictionary of the arguments
- `id`: a label that links this request to its result

If `.tool_calls` is empty, the model just answered in text.

### Closing the circle by hand
Using a tool takes four moves:

1. Call the model (with the tools bound). Read `.tool_calls`.
2. Run each tool yourself with `tool.invoke(call["args"])`.
3. Wrap each result in a `ToolMessage(content=result, tool_call_id=call["id"])`. The id tells the model which request this answers.
4. Call the model again with the whole list: your first messages, the model's own `AIMessage` with the tool calls, and the `ToolMessage` results. Now the model can write its answer.

The model may ask for more tools again. Repeating the moves until it stops is a loop, and that loop is what `create_agent` gives you in the next lesson.

### Good tools
A good tool has a clear description, short results, hints in its errors, and limits. The tools in this course touch only one folder, called the workspace. A path that leads outside it, such as `/etc/passwd` or `../..`, is refused. This "fence" matters because the model can be tricked or can make mistakes, so the safety must live in your code, not in the prompt.

### Before the code
Teacher note: Ask this one question and wait: "Where does the model get the information it uses to decide when to call one of your tools?" Turn it into a multiple-choice question with these four options, in this order: A) From reading the Python code inside the function body. B) From the .env file that holds the project settings. C) From whatever the tool returned the last time it ran. D) From the tool's name, its description (docstring) and its type-hinted arguments. (the right option is D; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(3) once). New: the sample workspace/ folder, src/mylc/tools/files.py, src/mylc/tools/__init__.py, tests/test_tools.py, scripts/show_tools.py and scripts/tool_calls.py; config.py gets one new line (WORKSPACE). Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: files.py holds the plain functions and the fence, __init__.py wraps them with @tool. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Tell the learner to install the test tool first (pip install pytest). Give the commands and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. After the tests, ask what ONE tool their own agent (from set_dream_agent) would need, and write it in src/mylc/tools/mine.py with the same pattern (a plain function plus a @tool wrapper that returns a hint on errors) and add it to TOOLS; keep it small and make sure `python scripts/show_tools.py` still runs. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The work has three parts. `src/mylc/tools/files.py` holds the plain functions (`list_files`, `read_file`, `search_text`) and the fence `in_workspace`. They know nothing about LangChain, which makes them easy to test. `src/mylc/tools/__init__.py` wraps each one with `@tool`, and returns the helpful message when a function raises a `ValueError`. The list `TOOLS` has all three. The folder `workspace/` is a small sample project the tools may look at.

First the fast tests. They need no model and no key:

    pip install pytest
    pytest

Then see what the model sees about each tool:

    python scripts/show_tools.py

Last, one round of tool use done by hand. The model asks, your code runs the tool, and the model answers:

    python scripts/tool_calls.py "Where in the workspace folder is the function total_value defined, and what does it return?"

New this lesson:
- `workspace/` (a small sample project for the tools)
- `src/mylc/tools/files.py` (the plain functions and the fence)
- `src/mylc/tools/__init__.py` (the `@tool` wrappers and the list `TOOLS`)
- `tests/test_tools.py` (fast tests, no network)
- `scripts/show_tools.py` and `scripts/tool_calls.py` (commands you run)
- `src/mylc/config.py` (one new line: WORKSPACE)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, run `python scripts/show_tools.py` and read it as if you were the model. This is everything it knows. Which tool would you pick for "find where total_value is defined"? Do the descriptions make that clear?

Second, delete the docstring of one tool and run `python scripts/show_tools.py` again. Read the error: LangChain refuses a tool with no description. Then put the docstring back.

Third, test the fence: run `python scripts/tool_calls.py "Read the file ../../etc/passwd"`. Look at the tool call the model made and at the result your tool returned. The model may try, but your code answers with a hint and does not leave the folder.

### Before you go on
You wrote tools, bound them to a model and closed the loop by hand once. In the next lesson, `create_agent` does all of it for you and keeps going until the job is done.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which of your own agent's actions would you turn into a tool first, and what would you write in its description so the model knows when to use it?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
