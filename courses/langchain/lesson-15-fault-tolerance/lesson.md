# Lesson 15: Fault Tolerance

Goal: keep the agent working when a tool or a model fails, with retries, fallbacks and error messages the model can use.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "MCP". Its goal, in the lesson's own words, is: "connect your agent to tools that live in other programs, using the Model Context Protocol." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Things fail
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

It is Tuesday morning, and the order service of the shop does not answer for two seconds, which happens to every service. The agent calls the tool, the tool raises `ConnectionError`, and the whole run crashes with a long error message. The customer asked a simple question. Networks drop, services time out, free tiers have rate limits, and models have outages. **Fault tolerance** means the agent survives these moments.

### Think about the kind of failure first
- **A short problem** (a dropped connection, a rate limit): waiting and trying again will work. This is **retry**.
- **A broken main model**: switch to another one. This is **fallback**.
- **A mistake the model can fix** (a wrong argument): tell the model what went wrong, and it can try again with better input. This is an **error message**.
- **A permanent problem**: retrying only wastes time. Stop and tell the user.

### ToolErrorMiddleware
Instead of letting a tool exception stop the run, it turns it into an error `ToolMessage` that the model reads. Its main parameter is a function, `on_error(exception, request)`. It returns text for the model, or `None` to let the error go up and stop the run. The `request` holds the tool call, for example `request.tool_call["name"]`. You may also give `tools=[...]` to limit it to some tools. Prefer text that names the type of the error over the raw message, which can carry internal details. It does not retry anything by itself, and it needs a recent LangChain (1.3.14 or newer).

### ToolRetryMiddleware and ModelRetryMiddleware
They try again, and wait longer each time. They share these parameters:

| Parameter | What it does |
| --- | --- |
| `max_retries` | How many retries after the first try. The default is 2, so 3 tries in total |
| `initial_delay` | Seconds to wait before the first retry. The default is 1.0 |
| `backoff_factor` | Each wait is multiplied by this. The default is 2.0, so 1, 2, 4 seconds. 0.0 means a constant wait |
| `max_delay` | The longest single wait. The default is 60 |
| `jitter` | Add random variation of about 25% to each wait. It stops many clients from retrying at the same moment. On by default |
| `retry_on` | Which errors to retry: a tuple of exception types, or a function that returns `True` or `False` |
| `on_failure` | What to do when the retries are used up: `"continue"` (the default, return an error message), `"error"` (raise), or your own function |

`ToolRetryMiddleware` also has `tools=[...]` to retry only some tools. With the tool retry, the middleware order matters: put `ToolErrorMiddleware` first and the retry after it, with `on_failure="error"`, so that after the last retry the error reaches the error middleware and becomes a message.

### ModelFallbackMiddleware
`ModelFallbackMiddleware(first_model, *more_models)` tries the next model when the main one fails. The models can be strings like `"provider:model"` or model objects. It helps with outages, and also with cost (fall back to a cheaper model). Order matters again: put the fallback **outside** (earlier in the list) and the retry **inside**, so the agent first retries the main model, and only then switches.

### What must not be retried blindly
A retry repeats the call. For a lookup that is harmless. For a tool that sends an email, charges a card or creates an order, a retry after an unclear failure can do it **twice**. Use `tools=[...]` to retry only the safe ones, make the risky tool safe to repeat (for example with a unique request id), or leave it without a retry and use approval (the Human Approval lesson).

### Timeouts
Many failures are not errors but silence. Set a timeout, so a call that hangs is cut off and can be retried. Some chat models accept a `timeout` parameter, but check your provider's class, because support differs. LangGraph also has settings for time limits and retries of graph nodes, described in its fault-tolerance documentation. In this lesson we use the middleware.

### Before the code
Teacher note: Ask this one question and wait: "Which kind of tool is dangerous to retry automatically?" Turn it into a multiple-choice question with these four options, in this order: A) A tool that only reads one file from the workspace folder. B) A tool that lists the files inside one folder. C) A tool that looks up the weather for one city. D) A tool that charges a card, because a repeat could charge twice. (the right option is D; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(15) once). New: src/mylc/tools/flaky.py (a tool that fails on purpose), src/mylc/middleware/resilience.py, scripts/flaky_demo.py, scripts/fallback_demo.py and tests/test_resilience.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: flaky.py fails its first two calls with a ConnectionError, resilience.py builds the middleware lists in the right order and has a way to simulate an outage, and the two demos compare the cases side by side. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "In case 1 of flaky_demo.py, where there is no middleware at all, what will happen when the tool fails?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. If a class or argument name is refused in the learner's version, read the error together and check the built-in middleware page of the official docs. The fallback demo builds a tiny broken chat model on purpose: explain that a chat model needs only a name and a generate method. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small. `src/mylc/tools/flaky.py` has an order-status tool that fails its first two calls, as a real service might. `src/mylc/middleware/resilience.py` builds the two lists of middleware with the order from the docs, and has `simulate_outage` for testing. `scripts/flaky_demo.py` runs the same question three ways: with no protection, with the error middleware only, and with retry plus error middleware. `scripts/fallback_demo.py` builds a model that is always down and lets the fallback answer.

    pytest tests/test_resilience.py
    python scripts/flaky_demo.py
    python scripts/fallback_demo.py

New this lesson:
- `src/mylc/tools/flaky.py` (a tool that fails on purpose)
- `src/mylc/middleware/resilience.py` (error, retry and fallback middleware)
- `scripts/flaky_demo.py` and `scripts/fallback_demo.py` (compare the cases)
- `tests/test_resilience.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, in `flaky_demo.py`, use `tool_resilience(max_retries=1)` for case 3. The tool fails twice, so one retry is not enough. What does the agent say now, and how many times was the tool called?

Second, in `fallback_demo.py`, change `max_retries=1` to `max_retries=0`. How many times is the broken model tried now?

Third, think about your own agent: which of its tools would be unsafe to retry, and what would you do about it?

### Before you go on
Your agent now survives bad moments. That finishes the control stage: middleware, context, approval, guardrails and fault tolerance. The next stage connects the agent to the outside world and to other agents, starting with MCP.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which tool of your own agent is most likely to fail, how, and would a retry or a message to the model be the better answer?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
