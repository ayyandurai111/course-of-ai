# Lesson 16: MCP

Goal: connect your agent to tools that live in other programs, using the Model Context Protocol.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai "langchain[mcp]"`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

The shop wants the agent to use a calendar, a database and a team chat. Someone already built a program for each, in another language. Rewriting each as a LangChain tool would be slow and would need updating forever.

```python
calendar_program = {"add_event": "written by another team, in another language"}
my_agent_tools = []

print("My agent can use:", my_agent_tools)
```

It prints:

```text
My agent can use: []
```

**Your guess:** What would two programs need so that one can use the other's tools? A) The same programming language B) An agreed way to list the tools and call them C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "How does an MCP server with the stdio transport run?" Options: A) As a website on the public internet. B) Inside the language model. C) As a child process that your program starts and talks to. Right: C. Hint: with stdio there is no website; who starts the server?

**MCP**, the Model Context Protocol, is an open standard for offering tools. The program that offers them is a **server**. Your agent is the **client**. The client asks "what tools do you have?" and then calls them.

    agent (client)  <- list tools / call tool ->  MCP server  -> does the work

You build a server with FastMCP: write a function and put `@server.tool` above it. A server runs as a child process (**stdio**) or at a URL (**Streamable HTTP**). `MCPAdapter` from `langchain.mcp` connects to it and turns its tools into LangChain tools.

### Build it: async, and a server in its own file
The connection is async, so a few words first. `async def` makes a function that can pause while it waits. `await` means "wait here for the result". `asyncio.run(main())` starts it. `ainvoke` is the awaitable form of `invoke`. If you forget `await`, you get a coroutine object and not the result. Calling `invoke` on an MCP tool raises `NotImplementedError`.

Save this as `notes_server.py`:

    from fastmcp import FastMCP
    mcp = FastMCP("notes")

    @mcp.tool
    def read_note(name: str) -> str:
        """Read one note by its name."""
        return f"{name}: buy tent pegs"

    if __name__ == "__main__":
        mcp.run()   # stdio

In your agent file, in `main()`, give the adapter the path (`from pathlib import Path`):

    async with MCPAdapter(Path("notes_server.py")) as adapter:
        tools = await adapter.list_tools()

Several servers go in one dictionary: `{"mcpServers": {"notes": {"command": "python", "args": ["notes_server.py"]}}}`.

For a URL server, write `mcp.run(transport="http", port=8000)`, run the file in a second terminal, and use `MCPAdapter("http://127.0.0.1:8000/mcp")`.

### More detail (only if the learner asks)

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
A server is short. You create `FastMCP("name")`, decorate functions with `@mcp.tool` (the same idea as `@tool`: the docstring is the description, the type hints are the arguments), and call `mcp.run()`, which uses stdio by default. The course's project code has a small notes server in `servers/notes_server.py`.

### Careful: an MCP server is someone else's code
The tool names, descriptions and results come from the server. They are text your model reads, so a bad or hacked server can try prompt injection (the Guardrails lesson). Connect only to servers you trust, give them only what they need, and put the risky tools behind approval (the Human Approval lesson). The middleware you have works the same way on MCP tools.

### Also worth knowing
`MCPAdapter` needs `pip install "langchain[mcp]"`, is beta and is async. Its target may be a URL, a `Path` to a script, a FastMCP server object or a `{"mcpServers": {...}}` dictionary; a plain string that is not a URL is rejected on purpose. Tool names and results are text your model reads, so a bad server can try prompt injection. Connect only to servers you trust.

### From the course's full project
Experiments: add a tool to the server and see it appear with no change to the client. Ask for a note that does not exist. The notebook answers in text, and the agent reads that text.

## Code
Teacher note: Show the code. Ask: "Who runs read_note when the model asks for it?" Stop. Then they run it.

```python
import asyncio
import os
from fastmcp import FastMCP
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.mcp import MCPAdapter

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
server = FastMCP("notes")       # your MCP server, here in the same program

@server.tool
def read_note(name: str) -> str:
    """Read one note by its name."""
    return f"{name}: buy tent pegs"

async def main():
    async with MCPAdapter(server) as adapter:
        tools = await adapter.list_tools()
        print("server offers:", [t.name for t in tools])
        agent = create_agent(model, tools=tools)
        question = {"messages": [{"role": "user", "content": "What is in my todo note?"}]}
        result = await agent.ainvoke(question)
        print(result["messages"][-1].text)

asyncio.run(main())
```

How to read it:

- `FastMCP` and `@server.tool` create the server and one tool.
- `list_tools()` asks the server what it offers.
- `create_agent` takes those tools like any other tools.
- MCP tools are async, so the agent runs with `ainvoke`.

One example run (your wording may differ):

```text
server offers: ['read_note']
Your todo note says: buy tent pegs.
```

## Wrap
Teacher note: Ask: "Why put tools behind an MCP server?" One line from them. Then this teaser: "The next lesson splits a job between several agents."
