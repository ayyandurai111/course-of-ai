# Lesson 4: Tool Design

Goal: write tools that a model uses well, because the model only sees a name, a description and the inputs.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "MCP and Integrations". Its goal, in the lesson's own words, is: "move your tools out of the agent into a separate server that any agent can use, through the Model Context Protocol." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Perfect code, wrong answers
Teacher note: Tell the story, then ask the learner what they think went wrong before you explain.

Say a developer builds an agent to answer questions about customer orders. She gives it a tool called `get_order`, and the tool returns everything the database knows: forty fields, including internal codes and a long list of past events. Her first tests look fine. Then real users ask about orders with many events, and the agent starts giving wrong delivery dates.

The model is not broken. Each result is so long that the important facts are buried, and the tool description never says which field holds the delivery date. She fixes it in an afternoon: the tool now returns six fields with clear names, and the description explains what each one means.

Writing a tool is two jobs. One is normal programming. The other is writing instructions for a very fast new teammate who will never ask you a question. The second job is the one most developers forget.

### A tool is a prompt in disguise
The model never sees your code. It sees three things: a name, a description, and a list of inputs. A tool is an action the model can ask for. Your code runs it, and the result goes back into the messages list.

Read this tool the way the model reads it: name `search`, description "Searches.", one input `q`. Searches what? Files? The web? A database? What should `q` look like: one word, a sentence, a regular expression? What comes back? When should the model use it, and when not? You know the answers because you wrote the code. The model knows none of them, so it guesses, and guessing is where agents go wrong.

Anthropic's engineering post "Writing effective tools for agents — with agents" (September 2025) says a tool is a contract between normal software, which always behaves the same way, and a model, which does not. Design tools for the model, not just as wrappers around your old functions, and test them with real tasks.

### Fewer tools, clearer descriptions
**Fewer, better tools.** It is tempting to turn every function into a tool. Each extra tool is one more thing the model must read and choose between. Say you build an agent that books meetings. You might start with `list_users`, `list_events`, `create_event` and `check_free_time`. To book one meeting the model must call three or four of them in order and carry results between calls. One tool, `schedule_event`, that takes the people and a time window and does the searching inside your code, is easier for the model and cheaper. Ask: what job is the model trying to do, and can one tool do the whole job?

**Say what it does, when to use it, and when not to.** Compare "Reads a file." with "Read one text file and return its content. Use list_files first if you are not sure of the path. Long files are cut off, and the end of the result says how much was cut." The second is longer and every sentence helps. Input names matter too: `path` is better than `p`. If a value needs a certain format, show an example.

### Short results, helpful errors, separate risky tools
**Return what the model needs, not what your database has.** A tool result is for the model, and it goes into the messages list where it costs money at every step. Trim it. Return a name, not a long internal id, unless the model must use the id later. If a result could be very large, cut it off and say so: "Cut off: 8,000 more characters." Without that note the model may think it has seen everything and answer with full confidence.

**Make errors useful.** Compare `Error: [Errno 2] No such file or directory: 'nothing.txt'` with `No file at 'nothing.txt'. Files in '.': helpers.py, inventory.py, main.py`. The second gives the model what it needs for the next step. Every error message is a hint: say what went wrong and what to try.

**Keep risky tools apart.** Some tools only look, like reading a file. Others change things, like deleting one. Do not mix them in one tool with a "mode" input. Keep `read_file` and `delete_file` separate, so your safety code ("Safety and Sandboxing") can treat them differently, for example by asking a person before any delete.

### Before the tools
Teacher note: Ask this one question and wait: "Tool A is named `search` and says "Searches." Tool B is named `find_files` and says "Finds files whose name contains a word. Returns up to 20 paths." Which one will the model use better, and why?" A good answer: Tool B. The model sees only the name, the description and the inputs, so a clear description removes guessing. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(4) once). New: src/minihar/tools/ (the file tools move out of loop.py into src/minihar/tools/files.py) and tests/test_tools.py. Then look at src/minihar/tools/files.py. You just wrote it, so read it from the learner's project folder with your own file tools (get_code(4, "src/minihar/tools/files.py") returns only the reference copy: use it only if that file is missing, never once per file), and point at the three habits in the code: hint-style errors, cut-off notes, and that search_text skips folders starting with a dot. Then give the command and ask the learner what tool they expect the agent to use first. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The loop is the same as "The Agent Loop". The new parts are three tools with good descriptions, and helper functions that return short results and helpful errors.

    python scripts/run.py "Where in the workspace folder is the function total_value defined, and what does it return?"

You should see the agent use `search_text` first instead of reading whole files. That is the model following your description. The answer is `inventory.py`: `total_value` adds up the count times the price of every item, in cents.

### Where the tools live
Until now the two tools sat inside the loop file. Now there are three, and they grow, so they get a folder of their own: `src/minihar/tools/`. The loop only decides which tool to call. The tools only do the work. Your teacher moves the code, adds an empty `__init__.py` (the file that makes a folder a package), and changes the imports, so `loop.py` now says `from minihar.tools import files`.

All three tools open paths inside the workspace folder from the first lesson, so `.` means `workspace/` and a path like `notes.md` means `workspace/notes.md`. That is the point of the workspace: the agent works on sample files and never on its own code. Your own code and `.env` are not in its reach, because they are not in that folder.

This lesson also adds your first test, `tests/test_tools.py`. The tools are plain Python with no network, so a test runs in a second and costs nothing. It checks the habits above: the error lists the files that exist, the cut-off note appears, and search results show a short path inside the workspace. Your teacher installs pytest (`pip install pytest`) and runs `pytest`.

New this lesson:
- `src/minihar/tools/files.py` (the three tools; other files import them)
- `src/minihar/tools/__init__.py` (makes `tools` a package)
- `tests/test_tools.py` (fast checks of the tools, no network)

## Step 3: Break it
Teacher note: One test at a time. Before the first test ask: "If the description is only 'Reads.', will the model still pick the right tool?" Before the third test ask what the model will do after the error comes back. Make each edit yourself, let the learner run it, and compare their guess with the result. Put everything back after each test.

Try these one at a time, and put everything back after each one.

First, change the `read_file` description to just "Reads." and run the same question. The model may still do fine, because the task is small and the names are clear. The trouble starts when you have many tools with similar names. So do not decide that vague descriptions are safe because one test passed.

Second, remove the cut-off note from `read_file`, ask the agent to read a file longer than 5,000 characters, and describe the end of it. See what it says, and whether it tells you the file was cut.

Third, ask it to read a file that does not exist. Compare the next step with what happened in "The Agent Loop". A better error message should lead to a faster recovery.

### Before you go on
So far every tool lives inside your own program. But most teams do not want to rewrite the same tools for every agent. They want to write a tool once and let any agent use it. That is the idea behind the Model Context Protocol, the subject of the next lesson, "MCP and Integrations".

Teacher note: Before you call ship_and_next, ask this one question and wait: "Look at the tools your agent has now. Which one has the weakest description, and how would you rewrite it?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
