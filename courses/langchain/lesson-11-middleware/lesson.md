# Lesson 11: Middleware

Goal: run your own code around every model call and tool call of the agent, using middleware.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Context Engineering". Its goal, in the lesson's own words, is: "keep long conversations under control by clearing old tool results and summarizing old messages." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Code around the loop
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

A developer wants three small things from her agent: print a line before every model call, measure how long each tool takes, and put today's date in the system prompt. Without middleware she must open the agent loop and edit it, and the next feature means editing it again. **Middleware** solves this. It is code that runs around the steps of the loop, without changing the loop itself. You hand `create_agent` a list in the `middleware` parameter:

    create_agent(model, tools=tools, middleware=[first, second, third])

In the Your First Agent lesson you saw the loop: call the model, run tools, repeat. Middleware has hooks at each point of that loop.

### Two kinds of hooks
**Node hooks** run at one moment, one after another:

| Hook | When it runs |
| --- | --- |
| `before_agent` | Once, when the run starts |
| `before_model` | Before every model call |
| `after_model` | After every model call |
| `after_agent` | Once, when the run ends |

A node hook gets the `state` (the data of the run, such as the messages) and a `runtime`. It returns `None` (change nothing) or a dictionary that updates the state.

**Wrap hooks** surround one call, and they control it:

| Hook | It surrounds |
| --- | --- |
| `wrap_model_call` | Each model call |
| `wrap_tool_call` | Each tool call |

A wrap hook gets a `request` and a `handler`. Calling `handler(request)` runs the real thing (the model, the tool, or the next middleware). Because you decide whether and how to call it, a wrap hook can retry, skip, change the request, time it, or catch an error. For tools, `request.tool_call` is the model's request: a dictionary with `name`, `args` and `id`.

### Writing a hook: decorators
The quickest way is a decorator on a plain function. They come from `langchain.agents.middleware`:

    @before_model
    def log(state: AgentState, runtime: Runtime) -> dict | None: ...

    @wrap_tool_call
    def timing(request, handler): ...

`AgentState` comes from `langchain.agents` and `Runtime` from `langgraph.runtime`. There is also `@dynamic_prompt`: your function gets the request and returns a **string**, which becomes the system prompt for that model call. It runs before every call, so the prompt can use fresh facts, such as today's date, the user's name or the user's plan. The function must return the whole prompt, not just an addition.

### Writing a hook: a class
When one middleware needs several hooks, or settings of its own, subclass `AgentMiddleware` and write methods named like the hooks (`before_model(self, state, runtime)` and so on). Each middleware has a name, which is its class name by default. The agent refuses two middleware with the same name, so two instances of one class need different names.

### The order rules
With a list `[A, B, C]`:

- `before_*` hooks run **first to last**: A, B, C.
- `after_*` hooks run **last to first**: C, B, A.
- `wrap_*` hooks **nest**: A wraps B, which wraps C, which wraps the real call. The first in the list is the outermost.

This matters a lot later: a retry must be inside a fallback, a filter must run before a tool.

### Good habits
Keep each middleware small and about one job. Do not let a middleware crash the agent: catch your own errors. Put the plain logic in plain functions and test those, as we do here with `describe_reply`. LangChain also ships ready-made middleware for common jobs, and the next lessons use them.

### Before the code
Teacher note: Ask this one question and wait: "Middleware A, B and C are listed in this order. In which order do their after_model hooks run?" Turn it into a multiple-choice question with these four options, in this order: A) A, then B, then C: the same as the list order. B) In a random order, different on every run. C) C, then B, then A: the reverse of the list order. D) Only the first middleware in the list runs them. (the right option is C; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(11) once). New: src/mylc/middleware/custom.py, scripts/run_with_middleware.py and tests/test_middleware.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: custom.py shows both forms: decorator functions (log_before_model, log_after_model, time_tool_calls, make_dated_prompt) and a class (Tracer); run_with_middleware.py just passes a list to build_agent, which forwards it to create_agent. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "With [Tracer('A'), Tracer('B')] and one model call, in which order will the four lines print?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. If the agent refuses the middleware (for example about a name, or a missing hook argument), read the error together and check the custom middleware page of the official docs. If the learner already chose a goal (set_dream_agent), end by writing one small middleware of their own in custom.py for something THEIR agent should log or add to its prompt. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is a plain list. `src/mylc/middleware/custom.py` has the logging hooks, the tool timer, a dynamic prompt that adds today's date, and the `Tracer` class. `scripts/run_with_middleware.py` passes them to the agent. The agent code did not change at all.

First the fast tests, then the normal run, then the order demo:

    pytest tests/test_middleware.py
    python scripts/run_with_middleware.py "Which Python files are in the workspace folder?"
    python scripts/run_with_middleware.py --order

New this lesson:
- `src/mylc/middleware/custom.py` (hooks as functions, and as a class)
- `scripts/run_with_middleware.py` (the agent with your middleware)
- `tests/test_middleware.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, run `--order` and compare the printed order with your guess. Notice that `after_model` ran in the reverse order.

Second, put the same logger twice in the list, for example `[log_before_model, log_before_model]`, and run it. Read the error: it is the rule about names.

Third, change the text in `make_dated_prompt` to add "Answer in French." and run the normal command. The loop did not change, only a hook did.

### Before you go on
You can now run your own code at every point of the agent loop. The next lessons use ready-made middleware, starting with the one problem every long conversation hits: the context grows.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is one thing your own agent should log, measure or add to its prompt before every model call?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
