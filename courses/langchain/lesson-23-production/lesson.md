# Lesson 23: Production

Goal: put everything together in one agent and prepare it for real users.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: this is the last lesson of the course. Before you call ship_and_next, say honestly in two or three sentences what the learner has built and learned across the course. Do not invent a next lesson.

## Step 1: From a demo to a service
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

A demo works once, on your computer, with you watching. A **production** system works every day, for people you do not know, when you are asleep. The difference is not more features. It is everything that happens when things go wrong: a key leaks, a bill explodes, a service is down, a user is tricked, a library changes. You have built the parts, one lesson at a time. This lesson joins them and gives you a checklist.

### The capstone: every lesson in one agent
`production.py` builds one agent that uses the course:

| Part | Lesson |
| --- | --- |
| `ChatNVIDIA` model, `create_agent` | 2, 4 |
| Tools with a fence, and a document search tool | 3, 10 |
| A checkpointer (short-term memory) and a store (long-term memory) | 6, 7 |
| Hybrid search over your documents | 8, 9 |
| Middleware order | 11 |
| Clear and summarize old context | 12 |
| Human approval for risky tools | 13 |
| Personal-data filters, secret blocking and budgets | 14 |
| Error messages, retries and fallbacks | 15 |

The order of the middleware list matters, as you learned in the Middleware lesson: filters and limits first, then error handling and retries, then approval, then context. Read the file top to bottom: each line is a lesson.

### What changes between a demo and a service
**Versions.** LangChain moves fast. Pin the exact versions you tested, including LangGraph and Deep Agents (which is still before version 1.0). Read the release notes before an upgrade. Treat beta features (`langchain.mcp`, the model router, the auto mode) with extra care, and keep old code on `langchain-classic` rather than mixing styles.

**Secrets.** Keys live in environment variables or a secret manager, never in code or git, and you must know how to replace each one.

**Cost.** Set limits on model calls and tool calls, set `max_tokens`, clear and summarize old context, and look at token counts in traces to know what a normal run costs.

**Reliability.** Retry only what is safe to repeat. Have a fallback model. Put a timeout on every outside call.

**Safety.** Approval for risky tools, fences in the tools, filters for personal data, the least power each tool needs, and distrust of any text that comes from a document, a web page or a third-party server.

**Quality.** Fast unit tests on every change, evals before every release, and every real failure added to the dataset.

**State.** The in-memory checkpointer, store and vector store lose everything when the program stops. In production you use durable ones (the docs list database-backed options), thread ids and memory namespaces that include the user id, and a plan to delete a user's data and to rebuild the index when documents change.

**Observability.** Tracing with tags and metadata, someone who looks at failed runs, a way to switch the agent off, and a decision about what may be sent to a tracing service.

### Where it runs: the Agent Server
Your agent is a Python object, and real users need a service. The LangGraph CLI turns the `langgraph.json` from the Tracing lesson into an **Agent Server**, with an API for threads, runs and assistants, and a database for saving state. The commands are:

| Command | What it does |
| --- | --- |
| `langgraph dev` | A light local server, with no Docker. For development |
| `langgraph up` | Starts the server in Docker. It is production-like, and needs a license key for real production use |
| `langgraph build -t TAG` | Builds a Docker image of the server |
| `langgraph dockerfile PATH` | Writes the Dockerfile, if you want to customize it |
| `langgraph deploy` | Builds and deploys to LangSmith Deployments in one step |

The server also has simple routes such as a health check (`/ok`), `/info` and `/docs`. The other path is to put your agent inside your own web service and run it where you like. Both are fine. Pick the one your team can run and watch.

### What this course left out on purpose
The frontend (chat screens, generative UI), the hosted products of LangSmith (managed deep agents, no-code agent builders), and fine-tuning a model. They are real and useful, and they are built on the same ideas you now know.

### Before the code
Teacher note: Ask this one question and wait: "Why must you replace the in-memory checkpointer, store and vector store before real users arrive?" Turn it into a multiple-choice question with these four options, in this order: A) They are slower than databases, but otherwise work the same. B) LangChain refuses to run them when the program is deployed. C) They can only hold the data of a single user. D) They live only in program memory, so a restart loses everything. (the right option is D; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and finish
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(23) once). New: src/mylc/production.py (the capstone agent), scripts/assistant.py (a chat in the terminal with approvals and memory), PRODUCTION_CHECKLIST.md and tests/test_production.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: production.py has the prompt, the middleware list in the right order with a lesson number on every line, and build_production_agent that joins the search tool, the file tools, the memory tools and the risky tools. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "Which lesson do you think is the hardest to see working in the assistant, and why?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. The index from the RAG Foundations lesson must exist: run python scripts/ingest.py if it does not. The assistant uses every safety layer, so it makes more model calls than the earlier agents and the free API limits may slow it down. Walk the learner through one conversation that touches several lessons: a policy question (search), 'remember that I like short answers' (long-term memory), 'create a file scratch.txt and then delete it' (approval), and a question about a secret or personal data (filters). Then go through PRODUCTION_CHECKLIST.md together for the learner's own agent (from set_dream_agent): tick only what is true, and write down the three most important gaps. Do not pretend that the agent is production-ready: say honestly what is still in memory only. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

There are only a few new files, because this lesson joins what you built. `src/mylc/production.py` is the capstone: one prompt, one list of tools and one list of middleware, with a lesson number next to every part. `scripts/assistant.py` is a terminal chat for it. It remembers you by name, searches the documents, asks before it writes or deletes a file, and stops at its limits. `PRODUCTION_CHECKLIST.md` is the list from step 1, ready to tick.

    pytest tests/test_production.py
    python scripts/assistant.py

Try one conversation that touches many lessons: ask a policy question, tell it something to remember, ask it to create and delete `scratch.txt` (and decide each approval), and then type a card number.

New this lesson:
- `src/mylc/production.py` (every lesson in one agent)
- `scripts/assistant.py` (the finished assistant)
- `PRODUCTION_CHECKLIST.md` (what to check before real users)
- `tests/test_production.py` (fast tests, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, go through `PRODUCTION_CHECKLIST.md` for your own agent. Tick only what is really true today. Which three lines are open, and which one would hurt most if it stayed open?

Second, in `production_middleware`, move `make_hitl()` to the very top of the list and run the assistant. Does anything change? Explain the order rules from the Middleware lesson in your own words.

Third, stop the assistant and start it again, and ask what it knows about you. The in-memory parts are gone. Which single change from the checklist fixes that?

### You did it
You started with one call to a model. You now have an agent with tools, memory, your own documents, human approval, protection against misuse, retries, tests, traces and a plan to ship it. You know the names of the functions and what their parameters do, so you can read the official documentation, and you can tell an old tutorial from a current one.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is the first real job you will give your agent, and which one item of the checklist will you fix first?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
