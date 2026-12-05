# Lesson 22: Tracing

Goal: record every step of a run with LangSmith, and open your agent in Studio to look inside it.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Production". Its goal, in the lesson's own words, is: "put everything together in one agent and prepare it for real users." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Looking inside a run
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

A customer got a wrong answer yesterday, and you cannot reproduce it. Which tool did the agent call? With what arguments? What did the tool return? How long did each step take? You can add `print` lines everywhere, or you can **trace**. A **trace** records a whole run as a tree: the agent run at the top, under it each model call and each tool call, with the input, the output, the time and the token counts of every step. LangSmith is LangChain's service for traces. LangChain and LangGraph send traces by themselves once you switch tracing on.

### Switching tracing on
Tracing is controlled by environment variables:

| Variable | Meaning |
| --- | --- |
| `LANGSMITH_TRACING` | `true` turns tracing on. If you set it to `false`, no data leaves your machine |
| `LANGSMITH_API_KEY` | Your LangSmith key. You get it from your account settings, and a free account is enough to start |
| `LANGSMITH_PROJECT` | The project name that groups your traces. It is optional |

Our `.env` file can hold them, and `config.py` loads it, as it does with the NVIDIA key. Remember that the `.env` file stays out of git.

### Tracing only some runs: tracing_context
You can also trace just one block of code, even if the variable is not set, with `tracing_context` from the `langsmith` package:

    with langsmith.tracing_context(enabled=True, tags=["checkout"], metadata={"user": "demo"}):
        agent.invoke(...)

`tags` and `metadata` are labels you attach, so you can find and filter traces later, for example "all runs of the release 2.1" or "all runs of this customer".

### What to look for in a trace
Read it from the top. Did the agent call the right tool? Were the arguments sensible? What came back? Did a retry happen? Which step took the time, and which one used most of the tokens? Most wrong answers are one of three things: a wrong tool or wrong arguments, a tool result that did not contain the answer, or a model that ignored the result. A trace shows which one. A bad trace can also be added to a dataset, which is how a real failure becomes an eval case (the Testing lesson).

### Careful with privacy
A trace contains the prompts, the tool arguments and the tool results. That can be personal or secret data, and with tracing on it is sent to the tracing service. Decide on purpose what may be sent. Turn tracing off for sensitive data, or use the self-hosted option of LangSmith, and never put a secret in a prompt.

### Studio: look inside the agent while you build
**LangSmith Studio** is a visual tool that connects to your agent while it runs on your own computer. You see each step, the messages, the tool calls and the state, and you can run it with a new input. The setup takes three pieces:

1. **A config file, `langgraph.json`,** in the project root. Its keys are `dependencies` (usually `["."]`), `graphs` (a name for each agent, with the path of a file and the variable that holds it, like `"./src/mylc/studio_files.py:agent"`), and `env` (your `.env` file). The `graphs` key expects a compiled graph, and `create_agent` returns exactly that.
2. **The LangGraph CLI:** `pip install -U "langgraph-cli[inmem]"`. It needs Python 3.11 or newer.
3. **The command `langgraph dev`.** It starts a local server (the Agent Server) at `http://127.0.0.1:2024`, and Studio opens at `smith.langchain.com/studio/?baseUrl=http://127.0.0.1:2024`. Studio needs your LangSmith key in `.env`. Some browsers, such as Safari, block connections to localhost.

Do not give the agent your own checkpointer in a Studio file: the Agent Server manages saving by itself.

### Before the code
Teacher note: Ask this one question and wait: "What happens to your agent's prompts, tool arguments and results when LANGSMITH_TRACING is true?" Turn it into a multiple-choice question with these four options, in this order: A) Nothing leaves your computer, because traces stay in memory. B) Only the token counts are sent, never the text itself. C) They are sent to LangSmith as a trace, so private data needs a decision. D) They are written to a local file and nowhere else. (the right option is C; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(22) once). New: src/mylc/observability.py (tracing_status, describe_status and traced), scripts/traced_run.py, src/mylc/studio_files.py and studio_docs.py (the agents for Studio), langgraph.json, tests/test_observability.py, and an updated .env.example; requirements.txt gets langsmith and langgraph-cli[inmem]. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: observability.py reads the environment without ever returning the key, traced wraps tracing_context, the two studio files only expose an agent variable, and langgraph.json tells the CLI where they are. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "When tracing is ON, which parts of the run will you be able to open in LangSmith?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. Tell the learner to run pip install -r requirements.txt again first. A LangSmith account and API key are needed for the traced run and for Studio: guide the learner to create a free account at https://smith.langchain.com, and never ask for the key in the chat: it goes only into .env. If the learner does not want to create an account, finish the lesson with the fast tests and the explanation, and say honestly that the traced run and Studio were skipped. Tracing sends prompts and results to LangSmith: say so before the first traced run. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code is small. `src/mylc/observability.py` has `tracing_status` (what the environment says, never the key), `describe_status`, and `traced` (a `with` block that traces what is inside). `scripts/traced_run.py` runs the documents agent inside it and tells you where to look. `src/mylc/studio_files.py` and `studio_docs.py` each expose one agent in a variable named `agent`, and `langgraph.json` points at them. `.env.example` now has the three optional LangSmith lines.

First the fast tests, then the traced run, then Studio:

    pip install -r requirements.txt
    pytest tests/test_observability.py
    python scripts/traced_run.py
    langgraph dev

New this lesson:
- `src/mylc/observability.py` (tracing helpers)
- `scripts/traced_run.py` (a traced run)
- `src/mylc/studio_files.py`, `studio_docs.py` and `langgraph.json` (for Studio)
- `tests/test_observability.py` (fast tests, no network)
- `.env.example` (the LangSmith lines) and `requirements.txt` (two new packages)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, open the trace of `traced_run.py` and answer three questions from it: which tool calls were made, with what arguments, and which step was the slowest.

Second, in Studio, run the `docs` agent with a question that has two parts. Watch the steps appear, and compare them with the trace of the same question.

Third, search the traces for the tag `lesson-22`. Add another tag in `traced_run.py` and run it again. This is how you find one run among thousands.

### Before you go on
You can now see inside a run, on your machine and in a trace. One lesson is left: putting every piece together and getting ready for real users.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What would you want to find in a trace if your own agent gave a wrong answer to a customer, and what private data must NOT be in that trace?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
