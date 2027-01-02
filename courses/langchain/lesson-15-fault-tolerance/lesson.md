# Lesson 15: Fault Tolerance

Goal: keep the agent working when a tool or a model fails, with retries, fallbacks and error messages the model can use.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** What would you do? A) Try every tool again until it works B) Try again for harmless lookups, but be careful with actions such as payments C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Which tool is dangerous to retry automatically?" Options: A) A tool that reads one file. B) A tool that charges a card. C) A tool that looks up the weather. Right: B. Hint: what if the first call did work, and only the answer was lost?

**Fault tolerance** means the agent survives a failure. First ask what kind of failure it is.

    short problem          -> retry     (ToolRetryMiddleware)
    broken model           -> fallback  (ModelFallbackMiddleware)
    mistake model can fix  -> message   (ToolErrorMiddleware)

Example: `ToolRetryMiddleware(max_retries=2)` gives a tool up to 3 tries. A retry repeats the whole call, so it is safe for a lookup and risky for a payment.

### Build it: all the layers together
Each tool in the table is one line in the list. `on_error` is a function you write:

    from langchain.agents.middleware import (ToolErrorMiddleware,
        ToolRetryMiddleware, ModelFallbackMiddleware, ModelRetryMiddleware)

    def explain(error, request):
        return f"{request.tool_call['name']} failed: {type(error).__name__}"

    agent = create_agent(model, tools=tools, middleware=[
        ModelFallbackMiddleware(backup_model),
        ModelRetryMiddleware(max_retries=2, on_failure="error"),
        ToolErrorMiddleware(explain),
        ToolRetryMiddleware(max_retries=2, on_failure="error")])

`backup_model` is a second `ChatOpenAI` with another model name. Set `timeout=30` on both models. `on_failure="error"` matters for the model retry too: without it, the retry returns an error message and the fallback never runs.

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
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.agents.middleware import ToolRetryMiddleware
from langchain.tools import tool

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
calls = 0

@tool
def order_status() -> str:
    """Look up the order status."""
    global calls
    calls += 1
    if calls < 3:
        raise ConnectionError("service is busy")
    return "shipped"

agent = create_agent(model, tools=[order_status],
                     middleware=[ToolRetryMiddleware(max_retries=2, initial_delay=0, jitter=False)])
result = agent.invoke({"messages": [{"role": "user", "content": "Where is my order?"}]})
print("calls:", calls)
print(result["messages"][-1].text)
```

How to read it:

- `order_status` fails twice on purpose, like a busy service.
- `max_retries=2` allows two more tries after the first.
- `initial_delay=0` skips the waiting, only for this demo.
- The model never sees the two failures, only the final result.

One example run (your wording may differ):

```text
calls: 3
Your order is shipped.
```

## Wrap
Teacher note: Ask: "Why retry a tool that fails now and then?" One line from them. Then this teaser: "The next lesson connects the agent to tools that live in other programs."
