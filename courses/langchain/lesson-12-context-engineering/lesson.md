# Lesson 12: Context Engineering

Goal: keep long conversations under control by clearing old tool results and summarizing old messages.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Human Approval". Its goal, in the lesson's own words, is: "pause the agent before a risky action, so a person can approve, edit or reject it." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: What the model reads every time
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Meena chats with the file agent for an hour. She asks it to read five files, and each file is pasted into the conversation as a tool result. On the next question, the agent sends ALL of it to the model again: the system prompt, every message, every long file. The calls get slower and more costly, and the model has more irrelevant text to be distracted by. In the end the conversation does not fit in the model's **context window**, the most text it can read at once.

**Context engineering** means deciding what goes into the model's context on each call. Two ready-made middleware from LangChain do the most common jobs.

### Cure 1: clear old tool results
Tool results are usually the biggest and the least reusable part: the agent read a file three turns ago and needs only what it learned. `ContextEditingMiddleware` applies a list of **edits**. The usual edit is `ClearToolUsesEdit`, and its parameters are:

| Parameter | What it does |
| --- | --- |
| `trigger` | The token count at which clearing starts. The default is 100000 |
| `keep` | How many of the newest tool results are never cleared. The default is 3 |
| `clear_at_least` | The least number of tokens to free when it runs. 0 means as much as needed |
| `clear_tool_inputs` | Also clear the arguments of the old tool calls. Off by default |
| `exclude_tools` | Tools whose results are never cleared |
| `placeholder` | The text that replaces a cleared result. The default is `[cleared]` |

`ContextEditingMiddleware(edits=[...], token_count_method="approximate")` counts tokens in an approximate way by default, or you can ask the model to count (`"model"`). A cleared result is not gone from your files: the agent can call the tool again if it needs it. So `exclude_tools` is for results the agent could NOT get again.

### Cure 2: summarize old messages
`SummarizationMiddleware` replaces the old part of the conversation with a short summary written by a model, and keeps the newest messages as they are. Its parameters:

| Parameter | What it does |
| --- | --- |
| `model` | The model that writes the summary. Required. A small, cheap one is fine |
| `trigger` | When to summarize (see below) |
| `keep` | How much recent context to keep untouched, for example `("messages", 20)`. This is the default |
| `summary_prompt` | Your own instructions for the summary. It must contain `{messages}` |
| `trim_tokens_to_summarize` | The most tokens given to the summary model. The default is 4000 |
| `token_counter` | Your own function for counting tokens |

The `trigger` and `keep` values are tuples with a kind and a number: `("tokens", 4000)`, `("messages", 20)` or `("fraction", 0.8)`. A **fraction** is part of the model's context size, and it needs the model's profile data, so use tokens or messages when you are not sure. A dictionary such as `{"tokens": 4000, "messages": 10}` means ALL conditions must be true (AND). A list of conditions means ANY of them (OR).

### Trade-offs
A summary is lossy. It keeps the gist, not the exact words or numbers, and it costs one extra model call. Facts that must never be lost belong in long-term memory (the Long-Term Memory lesson), not in a summary. Clear first and summarize second: the list order matters, because clearing is cheap and may already be enough.

### Before the code
Teacher note: Ask this one question and wait: "What does ClearToolUsesEdit do when the context gets bigger than its trigger?" Turn it into a multiple-choice question with these four options, in this order: A) It deletes the whole conversation and starts a new thread. B) It swaps older tool results for a placeholder and keeps the newest ones. C) It asks a model to summarize every message in the thread. D) It removes the tools from the agent so it cannot call them. (the right option is B; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(12) once). New: src/mylc/middleware/context.py (context_middleware and summarize_history), scripts/long_chat_demo.py and tests/test_context.py; config.py gets four numbers (SUMMARY_TRIGGER_MESSAGES, SUMMARY_KEEP_MESSAGES, CLEAR_TOOLS_TRIGGER_TOKENS, CLEAR_TOOLS_KEEP). Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: context.py builds the two middleware in the right order from the numbers in config.py, and the demo runs seven turns on one thread and prints what the saved history looks like after each turn. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "At which turn will the saved history first get SHORTER?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. The numbers in config.py are small on purpose so the effects show quickly. If nothing is cleared, the tool results may be smaller than the trigger: let the learner lower CLEAR_TOOLS_TRIGGER_TOKENS and run again. Do not promise that the summary keeps every detail. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small. `src/mylc/middleware/context.py` builds the two middleware from numbers in `config.py` (the numbers are small on purpose, so you can see the effect). `summarize_history` makes one printable line about a message list. `scripts/long_chat_demo.py` runs seven turns on one thread, with a checkpointer so the agent remembers, and prints after each turn how the saved history looks. The last question asks about the very first thing in the chat, which tests what survived.

    pytest tests/test_context.py
    python scripts/long_chat_demo.py

New this lesson:
- `src/mylc/middleware/context.py` (clearing and summarizing)
- `scripts/long_chat_demo.py` (seven turns and a look at the history)
- `tests/test_context.py` (fast tests, no network)
- `src/mylc/config.py` (four new numbers)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, set `CLEAR_TOOLS_TRIGGER_TOKENS = 50` and run the demo. How many tool results show as cleared after each turn? Does the agent still answer the question about notes.md correctly?

Second, set `SUMMARY_TRIGGER_MESSAGES = 100`, so it never summarizes, and run it again. Compare the length of the history, and the answer to the last question, with the first run.

Third, set `SUMMARY_KEEP_MESSAGES = 1` and ask the last question again. What does a very small `keep` cost?

### Before you go on
Your agent can now run long conversations without drowning in its own history. The next lesson is about a different kind of control: stopping a risky action until a person says yes.

Teacher note: Before you call ship_and_next, ask this one question and wait: "In your own agent's job, which information must never be lost in a summary, and where would you keep it instead?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
