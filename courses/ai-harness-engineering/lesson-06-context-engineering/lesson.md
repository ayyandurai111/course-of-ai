# Lesson 6: Context Engineering

Goal: control what the model sees on each call, so a long run stays fast, cheap and accurate.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Prompt Engineering for Agents". Its goal, in the lesson's own words, is: "write instructions an agent follows well, and keep them healthy over months." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: The agent that got worse
Teacher note: Tell the story, then ask the learner why they think it happened.

Here is something strange about agents: many of them get worse the longer they work. Say a developer builds a code helper. In her tests it takes five steps, and it is great. In real use it takes forty steps. Around step thirty it starts asking for the same file again and again, and it seems to forget what the user asked at the start.

The model did not get tired. Its context was full of old file contents, and the important things were buried. The part of your harness that decides what the model sees on each call is called context engineering.

### What fills the window
The context window is the amount of text a model can read in one call. It is measured in tokens, which are small pieces of text, a bit shorter than a word on average. Everything the model reads in one call must fit.

As you saw in "The Agent Loop", your loop sends the whole conversation again at every step. So the window holds much more than your question: the system prompt, the descriptions of all the tools, your goal, every step the model took, and every tool result so far. Tool results usually grow fastest.

A bigger window does not fix this. Engineers have reported that models can do worse as the input gets longer, even on simple tasks. Anthropic's post "Effective context engineering for AI agents" (September 2025) describes context as a limited resource with smaller and smaller returns. The aim is not to include everything. It is to find the smallest set of useful information that makes the right action likely.

### Six ways to keep it healthy
You do not need all six in every agent. Start with the simplest one that fixes your problem.

1. **A clear, short system prompt.** These are the standing instructions at the start of every call. Do not fill them with one rule for every past failure, and do not keep them so vague they say nothing. Say what the agent is for, how to behave, and what to do when unsure. Add a line only when a real failure shows you need it. ("Prompt Engineering" goes deeper.)
2. **Load information just in time.** Do not paste whole documents at the start. Keep short references such as file paths, and let the agent fetch what it needs with a tool. Your `list_files` and `search_text` already work this way.
3. **Trim old tool results.** They are usually the biggest part, and often useful for only a step or two. Once the model has used a file's content, replace it with a short note. You will do this in the code.
4. **Compact the history.** When the context is nearly full, ask the model to write a short summary of the work so far, and start a new context from that summary. A summary always loses detail, so keep decisions, open problems and file names, and drop raw outputs.
5. **Keep notes outside the context.** Let the agent write progress notes to a file and read them later. That leads straight into "Memory and State".
6. **Use helper agents with clean windows.** A helper does a big, messy job in its own context and returns only a short result. That is the lesson on multi-agent systems.

### Cost and speed: reuse the beginning
Because your loop sends the same beginning at every step, some providers can reuse their earlier work on it. This is called prompt caching. If the start of the request is exactly the same as a recent one, the call can be cheaper and faster.

Not every provider does this, and the ones that do work in different ways, so read the guide of the provider you use. Do not expect a saving from the free NVIDIA models without checking. In our code the system prompt goes first, then the conversation. Two rules follow, and they are good habits with any provider. Keep the start stable and add new things at the end. And be careful with anything that changes early, such as a timestamp in the system prompt, because one early change can make everything after it miss the cache.

There are limits. Caching only starts above a minimum size that depends on the model, so a tiny agent like minihar will not benefit yet. The cache expires after a short time, and prices change, so check the current documentation. There is also a real tension: caching likes a past that never changes, while trimming changes the past on purpose. If you trim, do it in larger steps and less often.

### Before the trimming
Teacher note: Ask this one question and wait: "Your agent is on step 30, and its messages list holds ten big file contents from earlier steps. What would you cut first, and what must you keep?" A good answer: Cut the old tool results. Keep the goal, the system prompt and the newest results. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Build it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(6) once). New: src/minihar/context.py. The file src/minihar/loop.py changes (SYSTEM and the token check are added), and src/minihar/mcp/server.py is trimmed back to the three file tools. Show src/minihar/context.py and src/minihar/loop.py. Point at: SYSTEM, TOKEN_LIMIT, KEEP_RESULTS, clear_old_results (the first user message is plain text so it is never touched), and the used > TOKEN_LIMIT check at the end of the loop. Ask the learner to guess what the token numbers will do. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Four things are new: a system prompt, a visible token count after each model call, a limit, and `clear_old_results`, which replaces older tool results with a short note and always keeps the newest two.

    python scripts/run.py "Read every .py file in the workspace folder and tell me which one is the longest."

The right answer is `inventory.py`, which has 44 lines (the other two have 6 and 18). Watch the token count after each step. It should grow with every step, and it should drop or slow down once the limit is passed and old results are cleared. The exact numbers depend on your files. The workspace is small, so you may not reach the limit with these three files. Lower `TOKEN_LIMIT` in the next step to see the trimming at work.

### Where the context code goes
The rules for what the model sees are their own job, so they get their own file, `src/minihar/context.py`, with the two numbers and the function that clears old results. The loop imports them with `from minihar.context import TOKEN_LIMIT, clear_old_results`. This keeps `loop.py` about the order of steps, and `context.py` about what stays in the messages. The system prompt text stays in the loop for now, and it moves in the next lesson.

New this lesson:
- `src/minihar/context.py` (the token limit and the function that trims old results)

In `src/minihar/mcp/server.py` the three small extras from the last lesson (`count_files`, the resource and the prompt) are gone, because from here on the server only offers the file tools.

## Step 3: Break it
Teacher note: One test at a time. Before the first test ask what the agent will do when almost everything is trimmed at once. Before the second ask why removing every result right away might hurt. Before the third ask which change will move the behavior most: ten strict rules, or only "Help." Make each edit yourself and put everything back after each test.

First, set `TOKEN_LIMIT = 500` in `src/minihar/context.py` so trimming starts at once, and ask a task that needs earlier files. The agent has to call the tools again to get back what you removed. It may even go in circles, and that is a good moment to remember why "The Agent Loop" gave you a step limit.

Second, set `KEEP_RESULTS = 0` in the same file. Now every result is removed straight after it arrives. Watch what happens to the agent's work. Why is keeping the newest results important?

Third, make the system prompt (the `SYSTEM` text in `src/minihar/loop.py`) much worse. Replace it with a long list of ten strict rules and run the same task. Then replace it with only "Help." Compare. Which one changed the behavior most, and was it a good change?

### Before you go on
You can now control what the model sees during one run. One part of the context is still left: the words you write yourself. The system prompt is the only part you write by hand, and so far you wrote it in a few quick sentences. How do you write instructions that an agent follows well, call after call? That is the next lesson, "Prompt Engineering for Agents".

Teacher note: Before you call ship_and_next, ask this one question and wait: "In your agent, which tool result will grow the biggest, and when would you trim it?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
