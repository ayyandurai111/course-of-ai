# Lesson 3: The Agent Loop

Goal: write and understand the loop at the heart of every agent: call the model, run the tool, call again.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Tool Design". Its goal, in the lesson's own words, is: "write tools that a model uses well, because the model only sees a name, a description and the inputs." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: A loop with no brake
Teacher note: Tell it as a story. Then ask the learner what single change they would make.

Say a developer starts an agent in the evening and goes home. The agent cannot find a file, so it tries again. And again. The loop has no step limit, so by morning the agent has called the model hundreds of times with almost the same request, and each call carried a longer list of messages than the one before.

Nothing in the code was broken. The loop simply had no way to stop. Her first change the next day was one line: a limit on the number of steps.

This lesson is about that loop. The idea is easy. The details are where agents go wrong.

### Call, act, call again
An agent is built from three simple things. A model call sends text to the model and gets text back. A tool call is the model asking your program to run something, such as reading a file. A loop repeats some code until a condition is met.

The model never "keeps going" on its own. Each time it answers, it stops. If your program wants a second step, the program must call the model again. The loop is just that: call, act, call again.

The flow: ask the model. If it asks for a tool, run the tool, add the result to the list of messages, and ask again. If it does not ask for a tool, the job is done and you show the answer. Also stop when the step limit is reached.

### The messages list is the agent's mind
The model remembers nothing between calls. So on every step, the loop sends the whole conversation again: your goal, every tool request, and every result so far. That list of messages is the only memory the agent has during a run.

It is also why long runs get slow and expensive: the list gets longer every step. You will deal with that in "Context Engineering". For now remember this: when you build an agent, you are really building and growing one list.

### Before the loop
Teacher note: Ask this one question and wait: "A model answers once and then stops. If a job needs three steps, what must your program do?" A good answer: It must call the model again after each tool result, with the result added to the list of messages, until the model asks for no more tools. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Read the code
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(3) once). New: src/minihar/loop.py and scripts/run.py. Then walk through src/minihar/loop.py. You just wrote it, so read it from the learner's project folder with your own file tools (get_code(3, "src/minihar/loop.py") returns only the reference copy: use it only if that file is missing, never once per file), and walk through the file in small pieces: the tools list, run_tool, then the loop. Do not paste the whole file. Cover the four details below. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

The loop is about twenty lines. Four details decide whether it works:

**The stop check.** The loop ends when the answer has no tool requests in it (`tool_calls` is empty). The model decides when the job is done. (The answer also has a `finish_reason`. If it is `length`, the answer was cut off by `max_tokens`, and a real program should treat that case on its own.)

**The matching ids.** Every tool request has an `id`, and every result goes back in a message with the role `tool` and the same `tool_call_id`. If you forget one, the API refuses the next call. This is one of the most common bugs in a first loop.

**Errors go back to the model.** Look at the `try` and `except`. When a tool fails, the loop does not crash. It sends the error text back as the result, and the text starts with `Error:`. This API has no special flag for errors, so the words tell the model what happened. Often the model reads the error and tries something else. A crash gives it no chance to recover.

**The step limit.** `MAX_STEPS` is not optional. Without it, a confused agent can loop until your money runs out. The number 10 is not special. Pick a small number first and raise it only when real tasks need more.

One more thing: the model can ask for several tools in one answer. The loop already handles that, because it goes through every request in `tool_calls` and adds one `tool` message for each.

Two lines in the code are about this API in particular. First, the model sends the tool arguments as JSON text, so the loop turns them into a dictionary with `json.loads`. If the text is broken, the `try` catches it, and the model gets the error and can try again. Second, `extra_body=config.NO_THINKING` carries the "thinking" setting. Some models first write a long private note to themselves, and that note uses part of `max_tokens` before the real answer starts. A small agent like ours does not need it. Our default model only thinks when the request asks it to, so `NO_THINKING` in `src/minihar/config.py` is empty. If you switch to a model that thinks by default, that one line is where you turn it off. If a model you choose complains about this setting, delete that line.

Also say: the tools start in the workspace folder, but nothing stops a path such as `../` from leaving it, so this code can read any file you can read. That is fine for a test on your own computer, but not for anything else. "Safety and Sandboxing" adds a fence.

### Guess, then run
Teacher note: Ask the learner to guess how many times the model will be called BEFORE they run. Then give the command and wait for the output.

    python scripts/run.py "How many Python files are in the workspace folder, and what does the first one do?"

The workspace has 3 Python files. The first one in the list is `helpers.py`, and it turns a price in cents into text such as `$4.50`. Count the `step` lines in the output. The last call, the one with the final answer, does not print a step line, so the number of model calls is one more than the number of lines.

### Where the loop lives
The loop is code that other files could import, so it goes in the package. The command that starts it is something you run, so it goes in `scripts/`. Your teacher puts each file in its place and makes sure `from minihar import config, llm` works from both.

New this lesson:
- `src/minihar/loop.py` (the loop and the two first tools; other files can import it)
- `scripts/run.py` (a command you run: it gives the agent a goal)

## Step 3: Break it
Teacher note: One test at a time. Ask what they expect first, then let them run it.

Test 1, a limit that is too small. Set `MAX_STEPS = 1` in `src/minihar/loop.py` and run the same question. The agent gets one move, uses it on a tool, and stops with no answer. Think about what a user would see, and whether "Stopped: too many steps." is a good message.

Test 2, a file that does not exist. Run `python scripts/run.py "Read the file nothing.txt and tell me what is in it."` Watch what the model does after the error comes back. Most likely it lists the folder, or tells you the file is not there. It recovers because you sent the error back instead of crashing.

Test 3, watch the list grow. After the line `messages.append(...)` inside the loop, add `print(len(str(messages)))`. Run a task that needs several steps. The number grows at every step, because the whole history is sent every time. This is the cost you will learn to control in "Context Engineering".

### When should the loop stop?
The model saying "I am done" is the normal way out, but you should not trust it alone. Real loops also stop when the step limit is reached, when a time or money limit is reached, when the user cancels, or when the agent keeps repeating the same tool call with the same input, which usually means it is stuck.

Start with a very low step limit and a visible printout of every step. It is much easier to raise a limit later than to explain a surprise bill.

Next, in the lesson "Tool Design": how did the model choose between `list_files` and `read_file`? It only had your two short descriptions. If they were vague, it would pick the wrong tool. So let us learn to design tools well.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Think about your agent's main job. How many steps do you think it needs, and what step limit would you start with?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
