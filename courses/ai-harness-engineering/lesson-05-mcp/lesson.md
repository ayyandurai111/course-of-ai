# Lesson 5: MCP and Integrations

Goal: move your tools out of the agent into a separate server that any agent can use, through the Model Context Protocol.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Context Engineering". Its goal, in the lesson's own words, is: "control what the model sees on each call, so a long run stays fast, cheap and accurate." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: Three agents, three copies
Teacher note: Tell the story. Ask the learner how they would fix it.

Say a team has three agents. Each has its own copy of a `search_tickets` tool, because someone copied the code the first time and the second time. One day the ticket system changes how its API works. The team fixes two of the copies and forgets the third. For a week one agent returns old data, and nobody can tell why.

The fix is not better copying. The fix is to take the tools out of the agent, put them in one separate program, and let every agent talk to it. For that, all agents and all tool programs must agree on how to talk. That agreement is the Model Context Protocol, or MCP.

### One common plug
MCP is an open standard for how an AI application talks to a program that offers tools and data. Think of a common plug: without one, every agent needs special code for every service; with one, each agent learns the plug once and each service builds it once.

There are three roles. The **host** is the AI application, such as your agent or a chat app. The **client** is the part inside the host that talks to one server. The **server** is the program that offers the tools. In this lesson `minihar` is the host, and it uses a client to talk to a server you will write.

A server can offer three kinds of things, and the difference is who controls each one. **Tools** are actions the model can ask for; the model decides when to use them. **Resources** are data the application chooses to load, such as a file or a record; the app decides. **Prompts** are ready-made instruction templates the user can pick, such as "review this code". Most servers offer tools first. This lesson builds tools, and Step 4 shows one resource and one prompt.

There are two standard ways to connect, called transports. With **stdio**, the client starts the server as a local program and talks through its standard input and output. It is the simplest, and good for servers on your own computer. With **Streamable HTTP**, the server runs somewhere else and the client connects to its web address, which suits remote servers shared by many people. Older HTTP-plus-SSE servers still exist, but that transport is deprecated, so new servers should use Streamable HTTP. If a server needs a secret such as an API key, stdio servers normally read it from an environment variable.

### What is on the wire
Under the hood, client and server send small JSON messages in a format called JSON-RPC 2.0. The current MCP specification is dated 2026-07-28, and it is **stateless**. That means nothing has to happen before the first request. There is no setup step, and the server keeps no record of the client.

So every request carries what the server needs to answer it: the version of MCP the client speaks, and what the client can do (its capabilities). The client can also say who it is. If the server cannot speak that version, it answers with an error, and the client can try another one.

To learn about a server before using it, the client sends `server/discover`. Every server must answer it. The answer lists the versions the server speaks, what it can do, and its name. Then the client asks `tools/list` to see the tools. When the model wants a tool, the client sends `tools/call` with the tool name and arguments, and the server answers with the result and an `isError` flag.

You will rarely write these messages yourself, because an SDK does it. The Python SDK v2 has one `Client` object that does the version work for you, and a server written with it also works with older clients. But nothing magic happens: a tool call is a message in and a message out, just as in your own loop. The specification has dated versions and changes over time, so check the current one before you build something real.

### No hidden memory
Because each request stands alone, the server does not remember you between calls. The list of tools does not change from one connection to the next either.

What if a server must remember something? Say it is building a report over several calls. Then the server gives out a **handle**: an id it makes up. The tool that starts the work returns the id. The model passes that id as a normal argument to the next tool, for example `add_section(report_id, text)`. The memory lives in the server, and the handle is only the key. Treat a handle like any other input: check it before you use it.

### What to skip for now
Some parts of MCP are **deprecated**. They are still in the specification, but they are planned for removal, and new work should not use them. As a beginner, skip these:

- **Roots.** Pass a folder or file as a tool argument instead.
- **Sampling**, where a server asks the host's model to write something. Call your model provider directly instead.
- **Logging**, MCP's own log messages. Log to `stderr`, or use OpenTelemetry.
- **HTTP+SSE**, the old remote transport. Use Streamable HTTP.
- **Dynamic Client Registration**, an old way for a client to sign up with a login server. Step 5 says what replaces it.

### Before the server
Teacher note: Ask this one question and wait: "In MCP, what does the server do, and who decides when a tool is used: the model or the app?" A good answer: The server offers the tools. The model decides when to ask for a tool. (Resources are the part the app chooses.) If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then call unlock_code with the learner's own words: its reply holds the next step, the code and the tests. Teach that step and follow its Teacher note. Do not ask "Shall we build?"; waiting for this answer is the only stop here. If the answer is off, explain the idea again with a new, simple example and ask one easier question; then call unlock_code with their next answer and go on.

## Step 2: Move the tools out
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(5) once). New: src/minihar/mcp/server.py (and an empty src/minihar/mcp/__init__.py). The file src/minihar/loop.py changes, and `mcp` is added to requirements.txt and pyproject.toml. Show the three files. Read them from the learner's project folder with your own file tools (get_code with a filename returns only the reference copy: use it only if a file is missing, never once per file): src/minihar/tools/files.py (the "Tool Design" tools), src/minihar/mcp/server.py, src/minihar/loop.py. Point out that the docstring becomes the tool description, that the client asks the server for the tool list instead of having it written in the file, and that `call` in `src/minihar/mcp/server.py` is what lets the "Tool Design" error hints reach the model. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Install the SDK. This lesson uses version 2 of the Python SDK, which is what a plain install gives you:

    pip install -r requirements.txt

Your teacher has added `mcp` to `requirements.txt`, so this one command installs it. Three files matter now:

- `src/minihar/tools/files.py` holds the helper functions from "Tool Design".
- `src/minihar/mcp/server.py` is the MCP server. It is built with `MCPServer`. Each function has a docstring, and the docstring becomes the tool description, so the "Tool Design" habits go there. The SDK builds the input schema from the type hints.
- `src/minihar/loop.py` is now an MCP client, built with the one `Client` object. The loop is the same as "The Agent Loop". The difference is where the tools come from (`mcp_client.list_tools()`) and who runs them (`mcp_client.call_tool(...)`). The model, the messages list, the step limit and the stop check are exactly the same.

One detail matters here. The tools in `tools/files.py` raise `ValueError` with a helpful hint. In SDK v2, the model sees an error message only if it is raised as a `ToolError`. Any other error is hidden, and the model sees just "Error executing tool". So the server file has a small helper, `call`, that turns one into the other. Without it, your hints from "Tool Design" would never reach the model. A tool error comes back to the client as a result with `is_error` set. A protocol-level failure is different: it raises `MCPError`, and the loop catches it and tells the model.

Run it:

    python scripts/run.py "Where in the workspace folder is the function total_value defined, and what does it return?"

It should behave as before. The client starts the server by itself, with the command `python -m minihar.mcp.server`, so you do not need a second terminal. (The `-m` form works because your package is installed with `pip install -e .`. The client also hands the server the `MINIHAR_*` settings, so the server and the agent look at the same workspace.)

### Where the server lives
The server is a program that any agent could start, but it is also part of this project, so it sits in its own sub-package, `src/minihar/mcp/`. You might wonder about the name: your package `minihar` now has a folder called `mcp`, and the MCP library is also called `mcp`. This is fine, because every import in this project uses the full name. Inside the server file, `from mcp.server.mcpserver import MCPServer` means the library, and `from minihar.tools import files` means your own code. Short names, such as `import tools`, would be the trouble, and the project does not use them.

The agent's loop and the tools do not know about each other any more. The only link is the protocol.

New this lesson:
- `src/minihar/mcp/server.py` (the MCP server that offers the tools)
- `src/minihar/mcp/__init__.py` (makes `mcp` a package)
- `src/minihar/tools/files.py` gets one more function, `count_files`, for step 3
- `src/minihar/loop.py` changes from a tool runner to an MCP client

And the file `scripts/run.py` now starts the loop with `asyncio.run`, because the client talks to the server in the background.

### Break it
Teacher note: One at a time. Ask for a prediction first.

First, add `print("hello")` to a tool function in `src/minihar/mcp/server.py` and run the agent. With stdio, the server's standard output is the channel for the protocol, so a stray `print` puts a line there that is not a message. With SDK v2 the tool call may still work, but the client complains with "Failed to parse JSONRPC message from server" and a long trace. Do not leave it in. To print for debugging, use `print("hello", file=sys.stderr)`.

Second, damage a docstring. Change the `read_file` description in `src/minihar/mcp/server.py` to "Reads." and run a task. This is the "Tool Design" test again, but now the description lives in another program, which makes it easy to forget.

Third, after the `tools = [...]` list in `run_agent` (in `src/minihar/loop.py`), add `import json; print(len(json.dumps(tools)))`. This is the size of your tool descriptions in characters, and they go to the model in every request. Now think: what if you connected five servers with twenty tools each?

## Step 3: Structured tool output
Teacher note: Show `FileCount` and `count_files` in src/minihar/mcp/server.py. Ask: "What is easier for a program to use, the text '4 files, 1 folder', or the two numbers files=4 and folders=1?" Point out that minihar still works, because it reads the text copy.

So far every tool returned text. Text is fine for a model. But a program that wants the numbers would have to read the text and guess. **Structured output** fixes this: the tool says what its result looks like, and returns values in that shape.

Look at `count_files` in `src/minihar/mcp/server.py`. Its return type is `FileCount`, which has two whole numbers, `files` and `folders`. The SDK turns that type into an `outputSchema` in the tool list, and it sends the values as `structuredContent` in every result. In Python, the names are `output_schema` and `structured_content`. The result also carries a text copy of the same values, so a client that only reads text, like `minihar`, keeps working.

Your three text tools carry a tiny schema as well: one field called `result`. A typed return like `FileCount` is how you get real fields.

Use structured output when a program, not only the model, will read the result: a chart, a form, a check. Keep the shape small and the field names clear.

## Step 4: One resource and one prompt
Teacher note: Show the two small functions at the end of src/minihar/mcp/server.py. Say that minihar skips them on purpose. Ask who picks each one: the app, or the user?

Step 1 named three kinds of things a server can offer. `src/minihar/mcp/server.py` now shows the other two, kept very small.

- The **resource** `minihar://limits` is a piece of text. Resources have a URI as their name. An app can choose to load it, for example to show the tool limits in a side panel. A client reads it with `read_resource("minihar://limits")`.
- The **prompt** `review_file` is a ready-made request with one argument, `path`. A person picks it, for example from a menu. A client asks for it with `get_prompt("review_file", {"path": "inventory.py"})` and gets back messages to send to the model.

`minihar` does not use either one, and that is on purpose. Our agent decides by itself, and it does that with tools. A resource is for the app to load, and a prompt is for a person to pick. `minihar` has no screen for either.

## Step 5: Securing a remote server with OAuth
Teacher note: Plain words only. Do not build a login server in this lesson. Ask: "Why is a secret in an environment variable fine for a stdio server, but not enough for a server on the internet?"

A stdio server runs on your own computer, started by your own program. Nobody else can reach it. A remote server, with Streamable HTTP, has a web address. Anyone who finds the address could call its tools. So a remote server must check who is calling.

MCP uses **OAuth** for this. In plain words: the server does not keep passwords. A separate service, the **authorization server**, logs the person in and checks what they allow. It gives the client an **access token**. Think of a visitor badge. The client sends the token with each request, and the server checks the badge before it runs any tool.

Three things to know:

- **Signing up a client.** A login server must know a client before it hands out badges. The old way, Dynamic Client Registration, is deprecated. The replacement is Client ID Metadata Documents, where the client uses a web address as its id.
- **No mixing of login servers.** The login server says who it is, and the client must check that this matches the server it started with. A client never reuses its credentials with a different login server.
- **Who is calling?** In the Python SDK, a server can look up the caller with `get_access_token()`.

The same tools work over Streamable HTTP. In the SDK you change how the server runs, and the tools stay the same: `mcp.run(transport="streamable-http", ...)`. This lesson keeps the server on stdio. Do not put a server on the internet without OAuth.

## Step 6: Four things you will meet later
Teacher note: One paragraph each. Do not build any of these now. If the learner asks to try the Inspector, make sure Node is installed first. Afterwards ask: "Which of these four would your own agent need first?" and wait.

**Asking the user in the middle of a task (elicitation).** Sometimes a tool needs an answer only a person can give, such as "which of these two accounts?". The server does not interrupt the call to ask. It ends the call early with a result that says `input_required` and lists what it needs. The client asks the person, then sends the same request again with the answers. This is called a multi round-trip request. In the Python SDK, a tool can have a `Resolve(fn)` parameter. Your function fills it, the model never sees it, and it can ask the user. `minihar` does not do this yet.

**Long-running tools (the tasks extension).** For work that takes minutes, such as a big export, the server can return a task handle at once instead of making the client wait. The client checks the task later. Tasks are an official extension, `io.modelcontextprotocol/tasks`, outside the core protocol. Check your SDK first. At the time of writing, the Python SDK v2.0.0 release notes list it as not included. Until it is, keep tools short, or use two tools and a handle as in "No hidden memory": one starts the work and returns an id, and one checks the id.

**Progress and cancellation.** A slow tool can report progress. In the Python SDK this is `ctx.report_progress(...)`, and the messages travel on the response of the request they belong to. If the client no longer wants the answer, it can cancel the request, and the server sends no answer for it. If a connection breaks while a request is running, that request is lost. The client must send it again as a new request.

**The MCP Inspector.** This is a developer tool to test a server without an agent and without a model. At the time of writing, it needs Node 22.19.0 or newer. Run `npx @modelcontextprotocol/inspector python -m minihar.mcp.server` from the project folder and it opens a page where you can list the tools and call them by hand. For a quick check in the terminal, run `npx @modelcontextprotocol/inspector --cli python -m minihar.mcp.server --method tools/list`. It prints the tools and exits. When a tool misbehaves, test it here first. If it works here, the problem is in the agent or the model, not in the server.

## Step 7: What you are trusting, and when not to use MCP
Teacher note: Explain this in your own words. Then ask: "A stranger offers you a free MCP server that can read your files. What would you check before you connect it?" Wait for the answer.

When you connect a server, you let a program you may not have written put text into your agent's context: tool names, descriptions and results. A careless or bad server can write descriptions or results that try to give the model new instructions. The MCP specification says hosts should let the user refuse tool calls and ask for confirmation for risky actions. So treat every server like a new dependency: know who wrote it, and keep a person in the loop for actions that change things.

A server can also add **tool annotations**. These are hints such as "this tool only reads" or "this tool may delete things". A host can use them to decide when to ask a person. But they are only hints from the server, and a server you do not trust can get them wrong. "Safety and Sandboxing" shows how to write and use them.

MCP adds a second process, a protocol and a version to keep in step. If your tools are used by one agent, a plain function as in "Tool Design" is simpler and easier to debug. MCP pays off when many agents or people need the same tools, when someone else built the tools, or when you want to add abilities without changing the agent. Many teams use both.

### Before you go on
Your agent can now use tools from any MCP server, and each tool brings its description and results into the model's context. Add more servers and more steps, and the context fills up fast. When it is full, the agent gets slow, costly and less accurate. So the next question is a hard one: what should the model see, and what should it not see? That is the next lesson, "Context Engineering".
