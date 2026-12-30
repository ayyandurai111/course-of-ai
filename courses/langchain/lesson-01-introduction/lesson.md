# Lesson 1: Introduction

Goal: Know what LangChain is, what an agent is and what you install.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Have you ever built an AI agent by hand? A developer did. She wrote a loop: call the model, run the tool it asks for, add the result, call the model again. Then her company asked for a different model, and parts of the file had to be rewritten.

```python
replies = ["TOOL list_files", "You have app.py and notes.md."]

reply = replies[0]                  # first model call
if reply.startswith("TOOL"):
    reply = replies[1]              # the loop, written by hand, for one step only
print(reply)
```

It prints:

```text
You have app.py and notes.md.
```

**Your guess:** Which parts of this would you want a library to write for you?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Why does LangChain keep each model provider in its own package, and which provider package connects to NVIDIA’s models?" Options: A) Every provider needs a different Python version; for NVIDIA that is langchain-openai. B) Only one provider can exist on a computer; for NVIDIA that is langchain-core. C) You install only the provider you use; for NVIDIA that is langchain-nvidia-ai-endpoints. D) Provider code is hidden inside langchain; for NVIDIA you install nothing extra. Right: C. Hint: think about what you would install if you never use most providers.

LangChain is a Python library that already does these jobs: it runs the loop, keeps the history and talks to many models in one standard way. Each model provider is its own package, so you install only the one you use.

### More detail (only if the learner asks)

**Have you ever built an AI agent by hand?**

Here is a small story. A developer wants an assistant that can answer questions about her project's files. She writes everything herself. First a loop: call the model, check whether it wants a tool, run the tool, add the result to the messages, call the model again. Then code to keep the chat history.

Next month her company asks for a different model, and the new model expects its messages in another format, so parts of the file must be rewritten. She keeps doing the same three jobs: run the loop, keep the history, talk to a model. LangChain is a library that already does these jobs, so she can spend her time on what is special about her agent. Its documentation says a first agent can be written in under ten lines.

The honest part: those ten lines still hide the same parts, a model, tools and a loop. First you look at each part, then you use the short version, so you know what is happening when something goes wrong.

### What LangChain is
LangChain is an open-source Python library for building with language models and agents. Two ideas matter most:

- **One standard way to talk to many models.** You write your agent once. Changing the model is a small change, not a rewrite.
- **Ready-made building blocks for agents.** Models, messages, tools, memory, and **middleware** (code that runs around every step of the agent, for example to limit costs or ask a person before something risky).

### What an agent is, in LangChain words
An **agent** is a model that can also act. In LangChain an agent is made of four things: a **model**, a list of **tools**, a **system prompt** (its instructions) and optional **middleware**. They run in a loop:

1. The model reads the messages and decides: answer now, or use a tool.
2. If it asks for a tool, your program runs it and adds the result to the messages, and the model decides again.
3. The loop ends when the model answers without asking for any tool.


### Where LangChain, LangGraph and Deep Agents fit

- **LangChain** gives you `create_agent`, the model interface and the building blocks. It is where you start.
- **LangGraph** is the lower layer. It is a framework for long-running, stateful programs, and LangChain agents run on top of it. It gives saving progress, pausing for a human and streaming.
- **Deep Agents** is built on top of LangChain agents. It comes with planning, file tools and helper agents already included, for big multi-step jobs.

### The honest part about old tutorials
Many tutorials use `initialize_agent`, `AgentExecutor` or `LLMChain`. That is the old way. In LangChain 1.0 the old chains moved to a package called `langchain-classic`, and `create_agent` became the standard way to build agents. This course teaches the current way.

### The packages, and what each install gives you
LangChain is not one package. Here are the ones you will meet:

| Package | What it gives you |
| --- | --- |
| `langchain` | `create_agent`, `init_chat_model`, middleware, and the message and tool helpers |
| `langchain-nvidia-ai-endpoints` | `ChatNVIDIA` (chat), `NVIDIAEmbeddings` and `NVIDIARerank`: the connection to NVIDIA's free hosted models |

Why is each model provider its own package? So you install `langchain` once, then add only the provider you use: here `langchain-nvidia-ai-endpoints`. To change provider later you add one package and change the model name.

### What you will build
An agent grows in five parts:

1. **The core:** models and messages, tools, your first agent, structured output
2. **Memory and knowledge:** memory, and answering from your own documents (RAG)
3. **Control:** middleware, asking a person before risky actions, guardrails, retries and fallbacks
4. **Connect and scale:** MCP, helper agents, Deep Agents, LangGraph
5. **Ship it:** streaming, testing, tracing and production

### Running the samples, and using a real model
The samples need Python 3.11 or newer and `pip install langchain`. LangChain 1.x needs at least 3.10, and the Deep Agents lesson needs 3.11. A virtual environment (`python -m venv .venv`) keeps this project's packages private.

No key is needed for the samples. To try a real model later, install `langchain-nvidia-ai-endpoints` and get a free key from https://build.nvidia.com. The key is a password: keep it in the `NVIDIA_API_KEY` environment variable or a `.env` file that git ignores, never in code. NVIDIA limits how fast you can call the models, so if you hit the limit, wait a minute. The install name uses dashes, the import name uses underscores.

## Code
Teacher note: Show the code. Ask: "What will the last line print?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

@tool
def list_files() -> str:
    """List the files in the project."""
    return "app.py, notes.md"

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "list_files", "args": {}, "id": "1"}]),
    AIMessage("You have app.py and notes.md."),
]))
agent = create_agent(model, tools=[list_files])
result = agent.invoke({"messages": [{"role": "user", "content": "What files do I have?"}]})
for message in result["messages"]:
    print(message.type, "|", message.text)
```

Expected:

```text
human | What files do I have?
ai |
tool | app.py, notes.md
ai | You have app.py and notes.md.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: look at what create_agent was given. Do not show the answer below until they have tried twice.

The same agent, but someone forgot to hand it the tool. The model asks for a tool and nothing runs.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

@tool
def list_files() -> str:
    """List the files in the project."""
    return "app.py, notes.md"

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "list_files", "args": {}, "id": "1"}]),
    AIMessage("You have app.py and notes.md."),
]))
agent = create_agent(model, tools=[])
result = agent.invoke({"messages": [{"role": "user", "content": "What files do I have?"}]})
for message in result["messages"]:
    print(message.type, "|", message.text)
```

It prints:

```text
human | What files do I have?
ai |
```

Answer (for the teacher):

```python
agent = create_agent(model, tools=[list_files])
```

With the fix it prints:

```text
human | What files do I have?
ai |
tool | app.py, notes.md
ai | You have app.py and notes.md.
```

## Wrap
Teacher note: Ask: "Why does the agent need the list of tools?" One line from them. Then this teaser: "The next lesson looks at what goes into one model call and what comes back."
