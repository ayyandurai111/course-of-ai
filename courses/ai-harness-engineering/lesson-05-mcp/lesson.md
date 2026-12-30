# Lesson 5: MCP and Integrations

Goal: Move your tools out of the agent into a separate server that any agent can use, through the Model Context Protocol.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

A team has three agents. Each has its own copy of a `search_tickets` tool. One day the ticket system changes how its API works. The team fixes two of the copies and forgets the third. For a week one agent returns old data, and nobody can tell why.

Teacher note (question): How would you set it up so this cannot happen again?
Teacher note (hint): Copying better is not the answer. How many places should the tool live in?
Teacher note (answer): One place: a separate program that all three agents talk to.

## Concept

The fix is not better copying.

Take the tools out of the agent, put them in one separate program, and let every agent talk to it. For that, all agents and tool programs must agree on how to talk. That agreement is the **Model Context Protocol (MCP)**.

The **host** is the AI application. The **client** is the part inside the host that talks to one server. The **server** is the program that offers the tools. The client asks `tools/list` to see the tools, and sends `tools/call` when the model wants one.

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

This is a simplified imitation in one file, not the real protocol: one `server` function that two agents call.

```python
def search_tickets(word):
    return f"3 tickets about {word}"

TOOLS = {"search_tickets": search_tickets}

def server(method, name=None, arg=None):
    if method == "tools/list":
        return list(TOOLS)
    return TOOLS[name](arg)

for agent in ["support", "sales"]:
    print(agent, "sees", server("tools/list"))
    print(agent, "gets", server("tools/call", "search_tickets", "login"))
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
support sees ['search_tickets']
support gets 3 tickets about login
sales sees ['search_tickets']
sales gets 3 tickets about login
```

Teacher note (question): What will the two agents see and get?
Teacher note (hint): They ask the same server.
Teacher note (answer): Both see ['search_tickets'] and both get "3 tickets about login".

## Break

A server started on your computer (the stdio transport) talks through its standard output. Someone adds a `print` to a tool for debugging, and the client breaks: that line is not a message.

```python
import io, json, sys
from contextlib import redirect_stdout

def tool():
    print("searching...")              # debug line
    return "3 tickets"

channel = io.StringIO()                # stands for the server's stdout
with redirect_stdout(channel):
    result = tool()
    print(json.dumps({"result": result}))

for line in channel.getvalue().splitlines():
    try:
        print("client got:", json.loads(line)["result"])
    except ValueError:
        print("client: cannot parse:", line)
```

Output of the broken code:

```text
client: cannot parse: searching...
client got: 3 tickets
```

Teacher note (question): Keep the debug message but stop it breaking the protocol. Change 1 line.
Teacher note (hint): A program has two output streams. Only one is the protocol channel.
Teacher note (answer): Send the debug print to sys.stderr.

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-    print("searching...")              # debug line
+    print("searching...", file=sys.stderr)
```

Teacher note (output after the fix):
```text
client got: 3 tickets
```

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
