# Lesson 5: MCP and Integrations

Goal: Move your tools out of the agent into a separate server that any agent can use, through the Model Context Protocol.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A team has three agents. Each has its own copy of a `search_tickets` tool. One day the ticket system changes how its API works. The team fixes two of the copies and forgets the third. For a week one agent returns old data, and nobody can tell why.

Teacher note (question): Three copies of one tool, and one was forgotten. What would you guess is safer? A) Keep one copy that all agents use B) Keep three and be careful C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): One place: a separate program that all three agents talk to.

## Concept

The fix is not better copying.

Take the tools out of the agent, put them in one separate program, and let every agent talk to it. For that, all agents and tool programs must agree on how to talk. That agreement is the **Model Context Protocol (MCP)**.

The **host** is the AI application. The **client** is the part inside the host that talks to one server. The **server** is the program that offers the tools. The client asks `tools/list` to see the tools, and sends `tools/call` when the model wants one.

**Building the two sides.** Those roles become a few lines of Python with the `mcp` package (version 2). First the server, which would hold the team's `search_tickets`:

    from mcp.server import MCPServer

    server = MCPServer("tickets")

    @server.tool()
    def search_tickets(word: str) -> str:
        """Search support tickets for one word."""
        return "login fails on phone"

    server.run()

`@server.tool()` is a **decorator**: a line that hands the function below it to the server. The server builds the schema for you. The function name is the tool name, the docstring is the description, and the type hints (`word: str`) give the input types. `server.run()` then waits for requests over stdio.

Now the client. It must wait for another program to answer, so this library uses `async`. `async def` makes a function that can pause. `await` pauses until the answer arrives. `asyncio.run(...)` starts it all.

    start = StdioServerParameters(command=sys.executable,
                                  args=["server.py"])

    async def main():
        async with Client(stdio_client(start)) as mcp:
            found = (await mcp.list_tools()).tools
            result = await mcp.call_tool("search_tickets", {"word": "login"})
            print(result.content[0].text)

    asyncio.run(main())

`StdioServerParameters` says which program to start. `sys.executable` is the Python you are running now. `stdio_client` starts it and connects the pipes. `Client` speaks MCP over them. `async with` closes both at the end.

### Go deeper (only if the learner asks)
MCP is an open standard for how an AI application talks to a program that offers tools and data. Think of a common plug: without one, every agent needs special code for every service; with one, each agent learns the plug once and each service builds it once.

There are three roles. The **host** is the AI application, such as your agent or a chat app. The **client** is the part inside the host that talks to one server. The **server** is the program that offers the tools.

A server can offer three kinds of things, and the difference is who controls each one. **Tools** are actions the model can ask for; the model decides when to use them. **Resources** are data the application chooses to load, such as a file or a record; the app decides. Most servers offer tools first.

There are two standard ways to connect, called transports. With **stdio**, the client starts the server as a local program and talks through its standard input and output. It is the simplest, and good for servers on your own computer. With **Streamable HTTP**, the server runs somewhere else and the client connects to its web address, which suits remote servers shared by many people. Older HTTP-plus-SSE servers still exist, but that transport is deprecated, so new servers should use Streamable HTTP. If a server needs a secret such as an API key, stdio servers normally read it from an environment variable.

Under the hood, client and server send small JSON messages in a format called JSON-RPC 2.0. The current MCP specification is dated 2026-07-28, and it is **stateless**. That means nothing has to happen before the first request. There is no setup step, and the server keeps no record of the client.

So every request carries what the server needs to answer it: the version of MCP the client speaks, and what the client can do (its capabilities). The client can also say who it is. If the server cannot speak that version, it answers with an error, and the client can try another one.

To learn about a server before using it, the client sends `server/discover`. Every server must answer it. The answer lists the versions the server speaks, what it can do, and its name. Then the client asks `tools/list` to see the tools. When the model wants a tool, the client sends `tools/call` with the tool name and arguments, and the server answers with the result and an `isError` flag.

Because each request stands alone, the server does not remember you between calls. The list of tools does not change from one connection to the next either.

What if a server must remember something? Say it is building a report over several calls. Then the server gives out a **handle**: an id it makes up. The tool that starts the work returns the id. The model passes that id as a normal argument to the next tool, for example `add_section(report_id, text)`. The memory lives in the server, and the handle is only the key. Treat a handle like any other input: check it before you use it.

Teacher note (question): In MCP, who decides when a tool is used, and who offers it? A) The model decides; the server offers it B) The server decides and offers C) The user's keyboard decides D) The client invents the tools
Teacher note (hint): The server is a shelf of tools. Then ask instead: "In your agent loop, who asked for read_file?"
Teacher note (answer): A. The server offers tools; the model decides when to ask for one.

## Code

A real MCP server and a real agent in one file, using the official `mcp` Python SDK. The agent starts the server, reads its tools, and the NVIDIA model picks one. Also run `pip install mcp`, and save the file as `tickets.py`.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import asyncio, json, os, sys
from mcp import Client, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.server import MCPServer

server = MCPServer("tickets")

@server.tool()
def search_tickets(word: str) -> str:
    """Search support tickets for one word."""
    tickets = ["login fails on phone", "payment is slow", "login code is late"]
    return "; ".join(t for t in tickets if word.lower() in t) or "none"

async def agent():
    from openai import OpenAI
    llm = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                 api_key=os.environ["NVIDIA_API_KEY"])
    start = StdioServerParameters(command=sys.executable, args=[__file__, "serve"])
    async with Client(stdio_client(start)) as mcp:
        found = (await mcp.list_tools()).tools                 # tools/list
        print("server offers:", [t.name for t in found])
        tools = [{"type": "function", "function": {
            "name": t.name, "description": t.description,
            "parameters": t.input_schema}} for t in found]
        msg = llm.chat.completions.create(
            model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
            messages=[{"role": "user", "content": "Find the login tickets."}],
            tools=tools, max_tokens=1000,
            extra_body={"chat_template_kwargs": {"enable_thinking": False}},
        ).choices[0].message
        for call in msg.tool_calls or []:
            args = json.loads(call.function.arguments)
            result = await mcp.call_tool(call.function.name, args)   # tools/call
            print("result:", result.content[0].text)

if "serve" in sys.argv:
    server.run()                 # this process is the MCP server
else:
    asyncio.run(agent())         # this process is the agent
```

How to read it:

- `@server.tool()` turns a plain function into a tool the MCP server offers.
- `list_tools` asks the server what it offers, and the list is rewritten for the model.
- `call_tool` sends the model's request to the server, which runs the function.
- The same file is both sides: with `serve` it is the server, without it the agent.

More on these lines, so you can write your own:

- Each tool from `list_tools` has `name`, `description` and `input_schema`. Those are the three parts of the schema from "Tool Design".
- `[__file__, "serve"]` starts this same file again. `sys.argv` holds those words, so that copy runs the server.
- `result.content[0].text` is the first piece of text. `result.is_error` is `True` for an unknown tool or a missing argument.
- In a stdio server, never use a plain `print()`. Normal output carries the protocol. Use `print("...", file=sys.stderr)`.
- The server does not get all your environment variables. If it needs a key, pass it: `StdioServerParameters(..., env={"TICKET_KEY": os.environ["TICKET_KEY"]})`.
- If importing `MCPServer` or `Client` fails, you have an old version. Run `pip install -U "mcp>=2"`.

For a remote server, end the server file with `server.run("streamable-http")`. The client then takes the address in place of the start settings: `Client("http://127.0.0.1:8000/mcp")`. This local address has no sign-in, so do not put it on the internet like this.

A server can also offer a resource, which is data the application reads:

    @server.resource("tickets://open")
    def open_tickets() -> str:
        return "login fails on phone"

The client reads it with `await mcp.read_resource("tickets://open")`, and the text is in `.contents[0].text`.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
server offers: ['search_tickets']
result: login fails on phone; login code is late
```

Teacher note (question): What will the server offer, and which tickets come back for the login request?
Teacher note (hint): Look at the function marked `@server.tool()`.
Teacher note (answer): It offers search_tickets and returns the two login tickets.

## Wrap

Your agent can now use tools from any server, and each tool brings its description and results into the model's context. Next, "Context Engineering": what should the model see, and what should it not see?

### Go deeper (only if the learner asks)
When you connect a server, you let a program you may not have written put text into your agent's context: tool names, descriptions and results. A careless or bad server can write descriptions or results that try to give the model new instructions. The MCP specification says hosts should let the user refuse tool calls and ask for confirmation for risky actions. So treat every server like a new dependency: know who wrote it, and keep a person in the loop for actions that change things.

A server can also add **tool annotations**. These are hints such as "this tool only reads" or "this tool may delete things". A host can use them to decide when to ask a person. But they are only hints from the server, and a server you do not trust can get them wrong. "Safety and Sandboxing" shows how to write and use them.

MCP adds a second process, a protocol and a version to keep in step. If your tools are used by one agent, a plain function as in "Tool Design" is simpler and easier to debug. MCP pays off when many agents or people need the same tools, when someone else built the tools, or when you want to add abilities without changing the agent. Many teams use both.

A stdio server runs on your own computer, started by your own program. Nobody else can reach it. A remote server, with Streamable HTTP, has a web address. Anyone who finds the address could call its tools. So a remote server must check who is calling.

MCP uses **OAuth** for this. In plain words: the server does not keep passwords. A separate service, the **authorization server**, logs the person in and checks what they allow. It gives the client an **access token**. Think of a visitor badge. The client sends the token with each request, and the server checks the badge before it runs any tool.

Teacher note (question): In one line: why put tools in one server instead of copying them into each agent?
Teacher note (hint): Think about the day the ticket API changed.
Teacher note (answer): A change is made once and every agent gets it.
