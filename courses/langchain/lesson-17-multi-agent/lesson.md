# Lesson 17: Multi-Agent

Goal: split a job between specialist agents, with a supervisor that calls them like tools, or a router that picks one.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Deep Agents". Its goal, in the lesson's own words, is: "hand a big, multi-step job to a deep agent that plans, delegates and writes files." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: One agent per job
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

Our agent now has tools for files, for documents, for memory and for notes. Each new tool makes the choice harder for the model, and one long prompt has to explain everything. A different design gives each job to a **specialist agent** with its own short prompt and only its own tools. Then something has to decide who does what. The LangChain docs describe five patterns:

| Pattern | The idea |
| --- | --- |
| **Subagents** | A main agent (the supervisor) calls specialists as tools. All routing passes through the main agent |
| **Handoffs** | Agents pass control to each other through tool calls. The behavior depends on the state, so it suits a conversation that moves through stages |
| **Skills** | One agent loads specialized prompts and knowledge on demand |
| **Router** | A routing step picks a specialist, or several in parallel, and the results are combined |
| **Custom workflow** | You draw the steps yourself with LangGraph (the next lessons) |

The docs also compare the cost. For a simple one-shot request, handoffs, skills and a router need about three model calls, and subagents need four, because every result flows back through the main agent. In return the supervisor keeps central control, and each subagent sees only what it needs. We build the two patterns you can see most clearly: subagents and router.

### Pattern 1: a subagent is an agent wrapped as a tool
You build a normal agent with `create_agent`, then wrap it in a function decorated with `@tool`. The decorator takes the tool name and a description:

    @tool("ask_docs_agent", description="Ask the documents specialist ...")
    def ask(question: str) -> str:
        result = subagent.invoke({"messages": [...]})
        return the last message of result

The supervisor is another `create_agent` whose `tools` are these wrappers. It decides which specialist to call and with what question, may call several in one turn, and combines the answers. These are the points to know, and all of them come from the docs:

- **Name and description steer the routing.** The supervisor picks a subagent only from them, so write them as carefully as a prompt.
- **The subagent sees only the question you send.** It does not see the main conversation. This isolates its context, but the supervisor must write complete questions.
- **The supervisor sees only the subagent's final message.** All the subagent's searches and tool calls stay hidden. A common mistake is a subagent that does the work but forgets to put the result in its final answer.
- **Calls are synchronous by default.** The supervisor waits for each subagent.
- **One tool per agent, or one dispatch tool.** A tool for each subagent gives you the most control over inputs and outputs. A single tool that takes the subagent's name as an argument is shorter when you have many. We use one tool per agent.

### Pattern 2: a router
A router has no loop. One cheap step classifies the question, and then the chosen specialist answers. We do the classification with structured output from the Structured Output lesson: a `Route` class with a `Literal` field, and `model.with_structured_output(Route)`. It makes fewer model calls than a supervisor and is easy to understand, but the specialists never talk to each other and a question about two topics needs extra work.

### Choosing
Use **one agent** while the tools are few and the prompt is short. Use a **router** when questions fall into clear groups. Use a **supervisor** when one question may need several specialists. Use **handoffs** when the conversation passes through stages. Every extra agent adds model calls, cost and things that can break, so split only when it helps. Limits (the Guardrails lesson) and tracing (the Tracing lesson) matter more with several agents.

### Before the code
Teacher note: Ask this one question and wait: "In the subagents pattern, what does the supervisor see of a subagent's work?" Turn it into a multiple-choice question with these four options, in this order: A) Only the subagent's final message, so its result must be in that message. B) Every message and tool call that the subagent made. C) Nothing at all, because subagents run in secret. D) Only the subagent's system prompt and its tool list. (the right option is A; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(17) once). New: src/mylc/multi/subagents.py (final_text, make_subagent_tool, build_supervisor), src/mylc/multi/router.py (Route, pick, route_and_run), scripts/multi_demo.py and tests/test_multi.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: make_subagent_tool wraps any agent as a tool using @tool(name, description=...), the supervisor is a normal agent whose tools are two wrappers, and router.py does the same job with one structured-output call and no loop. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "For the question about Python files AND the tent return window, which specialists will the supervisor call?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. The index from the RAG Foundations lesson must exist: run python scripts/ingest.py if it does not. The supervisor makes several model calls, so the free API limits may slow it down: let the learner wait a minute and run again. At the end, ask which specialists THEIR agent (from set_dream_agent) would need, and write one more subagent tool for the most useful one. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small, because it reuses the agents you already built. `src/mylc/multi/subagents.py` has `make_subagent_tool` (it wraps an agent as a tool), `final_text` (it reads the last message) and `build_supervisor` (a main agent whose tools are the files agent and the documents agent). `src/mylc/multi/router.py` has the router: a `Route` class and `route_and_run`. `scripts/multi_demo.py` runs either pattern.

    pytest tests/test_multi.py
    python scripts/multi_demo.py "Which Python files are in the workspace, and what is the tent return window?"
    python scripts/multi_demo.py --pattern router "How much is express shipping?"

New this lesson:
- `src/mylc/multi/subagents.py` (specialists as tools, and the supervisor)
- `src/mylc/multi/router.py` (a router that picks one specialist)
- `scripts/multi_demo.py` (run either pattern)
- `tests/test_multi.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, ask the supervisor a two-part question, then a one-part question. Look at "Specialists called". Does it call exactly the ones it needs?

Second, run the same two-part question with `--pattern router`. A router picks one specialist. What happens to the second part?

Third, make a tool description worse: change the description of `ask_docs_agent` to just "Ask something". Run the supervisor again. This is how much the description steers the routing.

### Before you go on
You have seen two ways to split a job. Both leave the steps to the model, or to one classification. The next lesson gives a bigger job to a ready-made harness that plans and delegates for itself.

Teacher note: Before you call ship_and_next, ask this one question and wait: "Which specialists would your own agent need, and would you connect them with a supervisor or a router, and why?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
