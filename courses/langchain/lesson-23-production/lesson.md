# Lesson 23: Production

Goal: put everything together in one agent and prepare it for real users.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A demo works once, on your computer, with you watching. A service works every day, for people you do not know, while you sleep. A key leaks, a bill explodes, a service is down, a user is tricked.

```python
calls = 0
while calls < 1000:          # a model that keeps asking for the same tool
    calls += 1
print("model calls on the bill:", calls)
```

It prints:

```text
model calls on the bill: 1000
```

**Your guess:** Which of the protections you know would you add before real users arrive?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Why must you replace the in-memory checkpointer, store and vector store before real users arrive?" Options: A) They are slower than databases, but otherwise work the same. B) LangChain refuses to run them when the program is deployed. C) They can only hold the data of a single user. D) They live only in program memory, so a restart loses everything. Right: D. Hint: what is left after the program restarts?

Production joins the parts: tools with a fence, memory, middleware for filters, budgets, errors, retries and approval, plus tests and traces. The in-memory checkpointer, store and vector store lose everything on restart, so use durable ones.

### More detail (only if the learner asks)

A demo works once, on your computer, with you watching. A **production** system works every day, for people you do not know, when you are asleep. The difference is not more features. It is everything that happens when things go wrong: a key leaks, a bill explodes, a service is down, a user is tricked, a library changes. You have built the parts, one lesson at a time. This lesson joins them and gives you a checklist.

### The capstone: every lesson in one agent
The course's project file `production.py` builds one agent that uses the course:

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

### Also worth knowing
Before real users: pin versions (Deep Agents is before 1.0), keep keys out of code and git, set `max_tokens` and limits, retry only what is safe, add a fallback and timeouts, filter personal data, run tests and evals, trace with tags, and have a way to switch the agent off and delete a user's data. To serve it, `langgraph dev` is for development, `langgraph up` runs in Docker and needs a license key for real production, `langgraph build` makes an image and `langgraph deploy` ships to LangSmith Deployments. Or put the agent in your own web service.

### From the course's full project
Experiments: go through the project's checklist. Tick only what is really true today. Restart the assistant and ask what it knows about you. The in-memory parts are gone. You started with one call to a model, and now you have a plan to ship an agent.

## Code
Teacher note: Show the code. Ask: "What will the model see, and what will be printed at the end?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import (PIIMiddleware, ModelCallLimitMiddleware,
                                         ToolRetryMiddleware, HumanInTheLoopMiddleware)
from langgraph.checkpoint.memory import InMemorySaver

class SpyModel(GenericFakeChatModel):      # stand-in model that shows what it was sent
    def bind_tools(self, tools, **kwargs):
        return self

    def _generate(self, messages, *args, **kwargs):
        print("model sees:", messages[-1].text)
        return super()._generate(messages, *args, **kwargs)

model = SpyModel(messages=iter([AIMessage("I cannot take card numbers in chat.")]))
agent = create_agent(model, checkpointer=InMemorySaver(), middleware=[
    PIIMiddleware("credit_card", strategy="mask"),     # filters and limits first
    ModelCallLimitMiddleware(run_limit=5),
    ToolRetryMiddleware(max_retries=2, tools=[]),      # then retries
    HumanInTheLoopMiddleware(interrupt_on={}),         # then approval
])
config = {"configurable": {"thread_id": "meena-1"}}
message = {"role": "user", "content": "My card is 4111 1111 1111 1111."}
result = agent.invoke({"messages": [message]}, config)
print(result["messages"][-1].text)
```

Expected:

```text
model sees: My card is **** **** **** 1111.
I cannot take card numbers in chat.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: one middleware counts model calls. Do not show the answer below until they have tried twice.

This model keeps asking for the same tool. Nothing limits the run, so the calls go on until the step limit.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from itertools import count
from langchain.agents import create_agent
from langchain.agents.middleware import ModelCallLimitMiddleware
from langchain.tools import tool
from langgraph.errors import GraphRecursionError

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

calls = 0

@tool
def check_stock() -> str:
    """Check the stock."""
    global calls
    calls += 1
    return "try again"

model = FakeModel(messages=(
    AIMessage("", tool_calls=[{"name": "check_stock", "args": {}, "id": str(n)}]) for n in count()))
agent = create_agent(model, tools=[check_stock], middleware=[])
try:
    agent.invoke({"messages": [{"role": "user", "content": "Stock?"}]}, {"recursion_limit": 40})
except GraphRecursionError:
    print("crashed")
print("tool calls:", calls)
```

It prints:

```text
crashed
tool calls: 20
```

Answer (for the teacher):

```python
agent = create_agent(model, tools=[check_stock], middleware=[ModelCallLimitMiddleware(run_limit=3)])
```

With the fix it prints:

```text
tool calls: 3
```

## Wrap
Teacher note: Ask: "Why must the in-memory parts be replaced before real users arrive?" One line from them. Then this teaser: "This was the last lesson: now pick the first real job for your agent."
