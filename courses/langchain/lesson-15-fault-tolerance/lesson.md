# Lesson 15: Fault Tolerance

Goal: keep the agent working when a tool or a model fails, with retries, fallbacks and error messages the model can use.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

The order service does not answer for two seconds, which happens to every service. The tool raises ConnectionError and the whole run crashes with a long error. The customer asked a simple question.

```python
calls = 0

def order_status():
    global calls
    calls += 1
    if calls < 3:
        raise ConnectionError("service is busy")
    return "shipped"

try:
    print(order_status())
except ConnectionError as error:
    print("crash:", error)
```

It prints:

```text
crash: service is busy
```

**Your guess:** What would you do, and would you do the same for every tool?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Which kind of tool is dangerous to retry automatically?" Options: A) A tool that only reads one file from the workspace folder. B) A tool that lists the files inside one folder. C) A tool that looks up the weather for one city. D) A tool that charges a card, because a repeat could charge twice. Right: D. Hint: what happens if the first call did work, and only the answer was lost?

Think about the failure first. A short problem: retry (`ToolRetryMiddleware`). A broken model: fallback (`ModelFallbackMiddleware`). A mistake the model can fix: return it as a message (`ToolErrorMiddleware`). A retry repeats the call.

### More detail (only if the learner asks)

It is Tuesday morning, and the order service of the shop does not answer for two seconds, which happens to every service. The agent calls the tool, the tool raises `ConnectionError`, and the whole run crashes with a long error message. The customer asked a simple question. Networks drop, services time out, free tiers have rate limits, and models have outages. **Fault tolerance** means the agent survives these moments.

### Think about the kind of failure first
- **A short problem** (a dropped connection, a rate limit): waiting and trying again will work. This is **retry**.
- **A broken main model**: switch to another one. This is **fallback**.
- **A mistake the model can fix** (a wrong argument): tell the model what went wrong, and it can try again with better input. This is an **error message**.
- **A permanent problem**: retrying only wastes time. Stop and tell the user.

### ToolErrorMiddleware
Instead of letting a tool exception stop the run, it turns it into an error `ToolMessage` that the model reads. Its main parameter is a function, `on_error(exception, request)`. It returns text for the model, or `None` to let the error go up and stop the run. The `request` holds the tool call, for example `request.tool_call["name"]`. You may also give `tools=[...]` to limit it to some tools. Prefer text that names the type of the error over the raw message, which can carry internal details. It does not retry anything by itself, and it needs a recent LangChain (1.3.14 or newer).

### ToolRetryMiddleware and ModelRetryMiddleware
They try again, and wait longer each time. They share these parameters:

| Parameter | What it does |
| --- | --- |
| `max_retries` | How many retries after the first try. The default is 2, so 3 tries in total |
| `initial_delay` | Seconds to wait before the first retry. The default is 1.0 |
| `backoff_factor` | Each wait is multiplied by this. The default is 2.0, so 1, 2, 4 seconds. 0.0 means a constant wait |
| `max_delay` | The longest single wait. The default is 60 |
| `jitter` | Add random variation of about 25% to each wait. It stops many clients from retrying at the same moment. On by default |
| `retry_on` | Which errors to retry: a tuple of exception types, or a function that returns `True` or `False` |
| `on_failure` | What to do when the retries are used up: `"continue"` (the default, return an error message), `"error"` (raise), or your own function |

`ToolRetryMiddleware` also has `tools=[...]` to retry only some tools. With the tool retry, the middleware order matters: put `ToolErrorMiddleware` first and the retry after it, with `on_failure="error"`, so that after the last retry the error reaches the error middleware and becomes a message.

### ModelFallbackMiddleware
`ModelFallbackMiddleware(first_model, *more_models)` tries the next model when the main one fails. The models can be strings like `"provider:model"` or model objects. It helps with outages, and also with cost (fall back to a cheaper model). Order matters again: put the fallback **outside** (earlier in the list) and the retry **inside**, so the agent first retries the main model, and only then switches.

### What must not be retried blindly
A retry repeats the call. For a lookup that is harmless. For a tool that sends an email, charges a card or creates an order, a retry after an unclear failure can do it **twice**. Use `tools=[...]` to retry only the safe ones, make the risky tool safe to repeat (for example with a unique request id), or leave it without a retry and use approval (the Human Approval lesson).

### Timeouts
Many failures are not errors but silence. Set a timeout, so a call that hangs is cut off and can be retried. Some chat models accept a `timeout` parameter, but check your provider's class, because support differs. LangGraph also has settings for time limits and retries of graph nodes, described in its fault-tolerance documentation. In this lesson we use the middleware.

### Also worth knowing
Defaults: 2 retries, first wait 1.0 s, each wait doubled, at most 60 s, with jitter. `on_failure` is `"continue"` or `"error"`. Put `ToolErrorMiddleware` first and the retry after it with `on_failure="error"`. Put a model fallback outside the model retry. Set timeouts, because many failures are silence.

### From the course's full project
The project builds a model that is always down and lets the fallback answer. Experiments: allow one retry for a tool that fails twice. The tool fails twice, so one retry is not enough. Then think about your own agent: which of its tools would be unsafe to retry?

## Code
Teacher note: Show the code. Ask: "How many times will the tool be called?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import ToolRetryMiddleware
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

calls = 0

@tool
def order_status() -> str:
    """Look up the order status."""
    global calls
    calls += 1
    if calls < 3:
        raise ConnectionError("service is busy")
    return "shipped"

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "order_status", "args": {}, "id": "1"}]),
    AIMessage("Your order is shipped.")]))
agent = create_agent(model, tools=[order_status],
                     middleware=[ToolRetryMiddleware(max_retries=2, initial_delay=0, jitter=False)])
result = agent.invoke({"messages": [{"role": "user", "content": "Where is my order?"}]})
print("calls:", calls)
print(result["messages"][-2].text, "|", result["messages"][-1].text)
```

Expected:

```text
calls: 3
shipped | Your order is shipped.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: the middleware can be limited to some tools. Do not show the answer below until they have tried twice.

The same retry now covers a tool that charges a card. The charge goes through, but the reply is lost, so the retry charges again.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import ToolRetryMiddleware
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

charges = []

@tool
def order_status() -> str:
    """Look up the order status."""
    return "shipped"

@tool
def charge_card() -> str:
    """Charge the customer's card."""
    charges.append(50)
    raise ConnectionError("charged, but the reply was lost")

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "charge_card", "args": {}, "id": "1"}]),
    AIMessage("Please check your bank.")]))
agent = create_agent(model, tools=[order_status, charge_card], middleware=[
    ToolRetryMiddleware(max_retries=2, initial_delay=0)])
try:
    agent.invoke({"messages": [{"role": "user", "content": "Pay."}]})
except ConnectionError as error:
    print("error:", error)
print("charges:", charges)
```

It prints:

```text
charges: [50, 50, 50]
```

Answer (for the teacher):

```python
ToolRetryMiddleware(max_retries=2, initial_delay=0, tools=[order_status])])
```

With the fix it prints:

```text
error: charged, but the reply was lost
charges: [50]
```

## Wrap
Teacher note: Ask: "Why is retrying a payment dangerous?" One line from them. Then this teaser: "The next lesson connects the agent to tools that live in other programs."
