# Lesson 16: MCP

Goal: connect your agent to tools that live in other programs, using the Model Context Protocol.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Multi-Agent". Its goal, in the lesson's own words, is: "split a job between specialist agents, with a supervisor that calls them like tools, or a router that picks one." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Tools that live somewhere else
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

So far every tool was a Python function inside your own project. Imagine the shop wants the agent to use a calendar, a database and a team chat. Someone has already built a program for each of those, in another language, by another team. Rewriting each one as a LangChain tool would be slow and would need updating forever. **MCP**, the Model Context Protocol, solves this. It is an open standard that describes how a program can offer tools to an AI application. A program that offers tools is an **MCP server**. Your agent is the **MCP client**. Any client can use any server, like any browser can open any website.

### Two ways a server can run (transports)
- **stdio:** the client starts the server as a **child process** on your computer and talks to it through standard input and output. Simple and private. This is how most local servers work.
- **Streamable HTTP:** the server runs somewhere and has a **URL**. The client sends requests to it. This is the usual way for remote servers. (An older HTTP style called SSE still exists for old servers.)

### Connecting from LangChain: MCPAdapter
In LangChain 1.4 and newer, MCP lives in the `langchain.mcp` namespace, and the class is `MCPAdapter`. It is built on a library called FastMCP, which handles the connection details. Three things to know:

- It needs the MCP extra: `pip install "langchain[mcp]"`.
- It is **beta**. Importing it prints a warning once, and the API may change. (Older tutorials use a separate package, `langchain-mcp-adapters`, with `MultiServerMCPClient`. The LangChain docs have a guide for moving from it.)
- It is **async**, so you use `async with`, `await`, and `agent.ainvoke(...)`.

The pattern is:

    async with MCPAdapter(target) as adapter:
        tools = await adapter.list_tools()
        agent = create_agent(model, tools=tools)

`list_tools()` asks the server what it offers and returns ordinary LangChain tools, so everything you learned still works on them: middleware, limits, approval. The `with` block opens the connection (and starts a child process for stdio) and closes it at the end.

### The target: what you connect to
`MCPAdapter(target)` works out the transport from the target:

| Target | What happens |
| --- | --- |
| A string that is an `http` or `https` URL | Streamable HTTP |
| A `Path` to a script | The script is started as a child process (stdio) |
| A FastMCP server object in your own program | Connected in memory, with no process and no network |
| A dictionary `{"mcpServers": {...}}` | Several servers behind one adapter. Their tool names get the server name as a prefix |
| A ready-made `fastmcp.Client` | Full control |

A plain string that is not a URL is **rejected on purpose**. Strings often come from configuration files or from a model, and a string naming a script could otherwise start a program. To run a script you must pass a `Path`.

### Writing a server yourself with FastMCP
A server is short. You create `FastMCP("name")`, decorate functions with `@mcp.tool` (the same idea as `@tool`: the docstring is the description, the type hints are the arguments), and call `mcp.run()`, which uses stdio by default. In this lesson you get a small notes server in `servers/notes_server.py`.

### Careful: an MCP server is someone else's code
The tool names, descriptions and results come from the server. They are text your model reads, so a bad or hacked server can try prompt injection (the Guardrails lesson). Connect only to servers you trust, give them only what they need, and put the risky tools behind approval (the Human Approval lesson). The middleware you have works the same way on MCP tools.

### Before the code
Teacher note: Ask this one question and wait: "How does an MCP server with the stdio transport run?" Turn it into a multiple-choice question with these four options, in this order: A) As a website at a URL on the public internet. B) As a child process that your program starts and talks to. C) Inside the language model, as part of its weights. D) As a table inside the vector store database. (the right option is B; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(16) once). New: servers/notes_server.py (a small MCP server), src/mylc/mcp/notes.py (the notebook logic, plain Python), src/mylc/mcp/client.py (make_adapter), scripts/mcp_agent.py and tests/test_notes.py; requirements.txt gets langchain[mcp]. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: notes.py holds the logic with no MCP in it so it can be tested, the server file only wraps it with @mcp.tool, and mcp_agent.py opens the adapter, lists the tools and runs the agent with ainvoke. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "How many tools will the server offer, and what will their names be?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. Tell the learner to run pip install -r requirements.txt again first, because the MCP extra is new. MCP in LangChain is beta, so if an import or a name differs in the learner's version, read the error together and check the MCP page of the official docs. The notes live in the memory of the server process, so they are gone when the script ends. The server file is a separate program that imports mylc: if it fails to start with an import error, check that the same virtual environment is active and that pip install -e . was run there. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The work has three parts. `src/mylc/mcp/notes.py` is a tiny notebook (add, read, list) in plain Python. `servers/notes_server.py` turns it into three MCP tools with FastMCP. `src/mylc/mcp/client.py` and `scripts/mcp_agent.py` are the client side: the script opens an `MCPAdapter` on the server file, asks for its tools, prints their names, builds an agent with them and runs it.

Install the new extra, run the fast tests, then ask the agent to use the server:

    pip install -r requirements.txt
    pytest tests/test_notes.py
    python scripts/mcp_agent.py "Save a note called todo with the text buy tent pegs, then list my notes."

New this lesson:
- `servers/notes_server.py` (an MCP server with three tools)
- `src/mylc/mcp/notes.py` and `client.py` (the notebook logic, and the connection)
- `scripts/mcp_agent.py` (an agent that uses the server's tools)
- `tests/test_notes.py` (fast tests, no MCP and no network)
- `requirements.txt` (the MCP extra)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, read the list of tools the script prints. They came from the server, not from your agent code. Add a fourth tool to `notes_server.py` (for example `delete_note`), run again, and see it appear with no change to the client.

Second, ask for a note that does not exist: `python scripts/mcp_agent.py "Read the note called shopping."`. The notebook answers in text, and the agent reads that text. Why is a text answer better than an error here?

Third, in `src/mylc/mcp/client.py`, give `MCPAdapter` the file path as a plain string instead of a `Path`. Read the error: it is the safety rule about strings.

### Before you go on
Your agent can now use tools written by anyone, in any language, and you saw the one rule to remember: tools from a server are not trusted code. Next, you split work between several agents.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is one tool or service your own agent would use through an MCP server, and what is the worst thing it could do if the server were hacked?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
