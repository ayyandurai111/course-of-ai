# Lesson 23: Production

Goal: put everything together in one agent and prepare it for real users.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** Real users are coming. What should protect the agent? A) A very long system prompt B) Filters, limits, retries and approval built around the model C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "The demo keeps memory with InMemorySaver. What happens to it when the program restarts?" Options: A) It is saved to disk automatically. B) It is sent to NVIDIA and kept there. C) It is lost, so real users need a database-backed saver. Right: C. Hint: read the name: in memory.

**Production** means real users. The model stays the same; you add protection around it.

    message -> filter -> call limit -> model -> retry for tools -> approval -> answer

Example: a card number is masked, a run is limited to 5 model calls, and a refund waits for a person. `InMemorySaver` keeps the conversation only while the program runs, so real users need a database-backed checkpointer.

### Build it: lasting memory and a web service
`InMemorySaver` and `InMemoryStore` forget on restart. With a Postgres database, `pip install "psycopg[binary]" langgraph-checkpoint-postgres`, then:

    from langgraph.checkpoint.postgres import PostgresSaver
    from langgraph.store.postgres import PostgresStore

    url = os.environ["DATABASE_URL"]
    with PostgresSaver.from_conn_string(url) as saver, \
         PostgresStore.from_conn_string(url) as store:
        saver.setup()   # makes the tables
        store.setup()
        agent = create_agent(model, checkpointer=saver, store=store)

Use the agent inside the `with` block. For your own web service, `pip install fastapi uvicorn`. Save this in `app.py` and run `uvicorn app:api`:

    api = FastAPI()   # from fastapi import FastAPI

    @api.post("/chat")
    def chat(thread: str, text: str):
        r = agent.invoke({"messages": [{"role": "user", "content": text}]},
                         {"configurable": {"thread_id": thread}})
        return {"answer": r["messages"][-1].text}

A real service also checks who may use each `thread`.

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
Teacher note: Show the code. Ask: "What will be stored and sent for the card number?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.agents.middleware import (PIIMiddleware, ModelCallLimitMiddleware,
                                         ToolRetryMiddleware, HumanInTheLoopMiddleware)
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
@tool
def refund(order_id: str) -> str:
    """Refund one order."""
    return f"refunded {order_id}"

agent = create_agent(model, tools=[refund], checkpointer=InMemorySaver(), middleware=[
    PIIMiddleware("credit_card", strategy="mask"),       # filters and limits first
    ModelCallLimitMiddleware(run_limit=5),
    ToolRetryMiddleware(max_retries=2, tools=[]),        # no tool is safe to retry here
    HumanInTheLoopMiddleware(interrupt_on={"refund": True}),
])
config = {"configurable": {"thread_id": "meena-1"}}
message = {"role": "user", "content": "My card is 4111 1111 1111 1111. Do not refund yet."}
result = agent.invoke({"messages": [message]}, config)
print("stored:", result["messages"][0].text)
print(result["messages"][-1].text)
```

How to read it:

- The filter runs before the model sees the message.
- `run_limit` caps model calls for one request.
- `interrupt_on` makes a refund wait for a person.
- `thread_id` keeps each conversation apart.

One example run (your wording may differ):

```text
stored: My card is **** **** **** 1111. Do not refund yet.
Okay, no refund yet. Please do not share card numbers in chat.
```

## Wrap
Teacher note: Ask: "Why must the in-memory parts be replaced before real users arrive?" One line from them. Then this teaser: "This was the last lesson: now pick the first real job for your agent."
