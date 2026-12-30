# Lesson 22: Tracing

Goal: record every step of a run with LangSmith, and open your agent in Studio to look inside it.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A customer got a wrong answer yesterday and you cannot reproduce it. Which tool did the agent call? With what arguments? What came back? How long did each step take?

```python
def agent(order_id):
    return "Sorry, I cannot find that order."

print(agent("a17"))        # why? the answer alone does not tell
```

It prints:

```text
Sorry, I cannot find that order.
```

**Your guess:** What would you want recorded about every step?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "What happens to your agent's prompts, tool arguments and results when LANGSMITH_TRACING is true?" Options: A) Nothing leaves your computer, because traces stay in memory. B) Only the token counts are sent, never the text itself. C) They are sent to LangSmith as a trace, so private data needs a decision. D) They are written to a local file and nowhere else. Right: C. Hint: a trace service is not on your computer.

A trace records a whole run as a tree: each model call and tool call with input, output, time and tokens. LangSmith collects traces when `LANGSMITH_TRACING` is `true`. A trace holds prompts and results, so private data needs a decision.

### More detail (only if the learner asks)

A customer got a wrong answer yesterday, and you cannot reproduce it. Which tool did the agent call? With what arguments? What did the tool return? How long did each step take? You can add `print` lines everywhere, or you can **trace**. A **trace** records a whole run as a tree: the agent run at the top, under it each model call and each tool call, with the input, the output, the time and the token counts of every step. LangSmith is LangChain's service for traces. LangChain and LangGraph send traces by themselves once you switch tracing on.

### Switching tracing on
Tracing is controlled by environment variables:

| Variable | Meaning |
| --- | --- |
| `LANGSMITH_TRACING` | `true` turns tracing on. If you set it to `false`, no data leaves your machine |
| `LANGSMITH_API_KEY` | Your LangSmith key. You get it from your account settings, and a free account is enough to start |
| `LANGSMITH_PROJECT` | The project name that groups your traces. It is optional |

A `.env` file can hold them. Remember that the `.env` file stays out of git.

### Tracing only some runs: tracing_context
You can also trace just one block of code, even if the variable is not set, with `tracing_context` from the `langsmith` package:

    with langsmith.tracing_context(enabled=True, tags=["checkout"], metadata={"user": "demo"}):
        agent.invoke(...)

`tags` and `metadata` are labels you attach, so you can find and filter traces later, for example "all runs of the release 2.1" or "all runs of this customer".

### What to look for in a trace
Read it from the top. Did the agent call the right tool? Were the arguments sensible? What came back? Did a retry happen? Which step took the time, and which one used most of the tokens? Most wrong answers are one of three things: a wrong tool or wrong arguments, a tool result that did not contain the answer, or a model that ignored the result. A trace shows which one. A bad trace can also be added to a dataset, which is how a real failure becomes an eval case (the Testing lesson).

### Careful with privacy
A trace contains the prompts, the tool arguments and the tool results. That can be personal or secret data, and with tracing on it is sent to the tracing service. Decide on purpose what may be sent. Turn tracing off for sensitive data, or use the self-hosted option of LangSmith, and never put a secret in a prompt.

### Studio: look inside the agent while you build
**LangSmith Studio** is a visual tool that connects to your agent while it runs on your own computer. You see each step, the messages, the tool calls and the state, and you can run it with a new input. The setup takes three pieces:

1. **A config file, `langgraph.json`,** in the project root. Its keys are `dependencies` (usually `["."]`), `graphs` (a name for each agent, with the path of a file and the variable that holds it, like `"./src/mylc/studio_files.py:agent"`), and `env` (your `.env` file). The `graphs` key expects a compiled graph, and `create_agent` returns exactly that.
2. **The LangGraph CLI:** `pip install -U "langgraph-cli[inmem]"`. It needs Python 3.11 or newer.
3. **The command `langgraph dev`.** It starts a local server (the Agent Server) at `http://127.0.0.1:2024`, and Studio opens at `smith.langchain.com/studio/?baseUrl=http://127.0.0.1:2024`. Studio needs your LangSmith key in `.env`. Some browsers, such as Safari, block connections to localhost.

Do not give the agent your own checkpointer in a Studio file: the Agent Server manages saving by itself.

### Also worth knowing
Sending traces to LangSmith needs a free LangSmith account and `LANGSMITH_API_KEY`, which is why this lesson traces locally. `LANGSMITH_PROJECT` groups traces, and `langsmith.tracing_context(enabled=True, tags=[...], metadata={...})` traces one block. Studio needs `langgraph.json`, `pip install -U "langgraph-cli[inmem]"`, `langgraph dev` and the key.

## Code
Teacher note: Show the code. Ask: "What will the two trace lines show?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain_core.callbacks import BaseCallbackHandler
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

class PrintTrace(BaseCallbackHandler):     # a tiny local trace: nothing leaves your machine
    def on_tool_start(self, serialized, input_str, **kwargs):
        print("tool in: ", serialized["name"], kwargs["inputs"])

    def on_tool_end(self, output, **kwargs):
        print("tool out:", output.content)

ORDERS = {"A17": "shipped"}

@tool
def order_status(order_id: str) -> str:
    """Look up one order."""
    key = order_id
    return ORDERS.get(key, "unknown order")

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "order_status", "args": {"order_id": "A17"}, "id": "1"}]),
    AIMessage("It is shipped.")]))
agent = create_agent(model, tools=[order_status])
agent.invoke({"messages": [{"role": "user", "content": "Order A17?"}]},
             {"callbacks": [PrintTrace()]})
```

Expected:

```text
tool in:  order_status {'order_id': 'A17'}
tool out: shipped
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: compare the argument in the trace with the key in ORDERS. Do not show the answer below until they have tried twice.

The customer typed `a17` with a space. Read the trace: was it a wrong tool, wrong arguments, or a tool result without the answer?

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain_core.callbacks import BaseCallbackHandler
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

class PrintTrace(BaseCallbackHandler):     # a tiny local trace: nothing leaves your machine
    def on_tool_start(self, serialized, input_str, **kwargs):
        print("tool in: ", serialized["name"], kwargs["inputs"])

    def on_tool_end(self, output, **kwargs):
        print("tool out:", output.content)

ORDERS = {"A17": "shipped"}

@tool
def order_status(order_id: str) -> str:
    """Look up one order."""
    key = order_id
    return ORDERS.get(key, "unknown order")

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "order_status", "args": {"order_id": "a17 "}, "id": "1"}]),
    AIMessage("I cannot find it.")]))
agent = create_agent(model, tools=[order_status])
agent.invoke({"messages": [{"role": "user", "content": "Order A17?"}]},
             {"callbacks": [PrintTrace()]})
```

It prints:

```text
tool in:  order_status {'order_id': 'a17 '}
tool out: unknown order
```

Answer (for the teacher):

```python
key = order_id.strip().upper()
```

With the fix it prints:

```text
tool in:  order_status {'order_id': 'a17 '}
tool out: shipped
```

## Wrap
Teacher note: Ask: "Why does a trace find the fault faster than the final answer?" One line from them. Then this teaser: "The next lesson puts every piece together for real users."
