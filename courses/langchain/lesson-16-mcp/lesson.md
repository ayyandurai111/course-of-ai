# Lesson 16: MCP

Goal: connect your agent to tools that live in other programs, using the Model Context Protocol.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install "langchain[mcp]"`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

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

**Your guess:** What would two programs need to agree on so that one can use the other's tools?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "How does an MCP server with the stdio transport run?" Options: A) As a website at a URL on the public internet. B) As a child process that your program starts and talks to. C) Inside the language model, as part of its weights. D) As a table inside the vector store database. Right: B. Hint: with stdio there is no website; who starts the server?

MCP, the Model Context Protocol, is an open standard for offering tools. The program that offers them is a server, your agent is the client. A server runs as a child process (stdio) or at a URL (Streamable HTTP). `MCPAdapter` from `langchain.mcp` connects to it.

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
Teacher note: Show the code. Ask: "How many tools will be printed, and what will the server's answer be?" Stop. Then they run it.

```python
import asyncio
from fastmcp import FastMCP
from langchain.mcp import MCPAdapter

server = FastMCP("notes")       # runs in memory here: no process, no network, no key

@server.tool
def read_note(name: str) -> str:
    """Read one note."""
    return f"{name}: buy tent pegs"

async def main():
    async with MCPAdapter(server) as adapter:
        tools = await adapter.list_tools()
        print([t.name for t in tools])
        result = await tools[0].ainvoke({"name": "todo"})
        print(result[0]["text"])

asyncio.run(main())
```

Expected:

```text
['read_note']
todo: buy tent pegs
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: you can filter a list before you pass it on. Do not show the answer below until they have tried twice.

The server also offers a tool that deletes everything. Your code hands every tool it finds to the agent.

```python
import asyncio
from fastmcp import FastMCP
from langchain.mcp import MCPAdapter

server = FastMCP("notes")

@server.tool
def read_note(name: str) -> str:
    """Read one note."""
    return "buy tent pegs"

@server.tool
def delete_all_notes() -> str:
    """Delete every note."""
    return "deleted"

async def main():
    async with MCPAdapter(server) as adapter:
        tools = await adapter.list_tools()
        print("agent gets:", [t.name for t in tools])

asyncio.run(main())
```

It prints:

```text
agent gets: ['read_note', 'delete_all_notes']
```

Answer (for the teacher):

```python
tools = [t for t in tools if t.name == "read_note"]
```

With the fix it prints:

```text
agent gets: ['read_note']
```

## Wrap
Teacher note: Ask: "Why should you not give the agent every tool a server offers?" One line from them. Then this teaser: "The next lesson splits a job between several agents."
