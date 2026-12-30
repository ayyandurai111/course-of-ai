# Lesson 11: Middleware

Goal: run your own code around every model call and tool call of the agent, using middleware.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

A developer wants to print a line before every model call, time each tool and put today's date in the system prompt. Without help she must edit the agent loop, and edit it again for the next feature.

```python
def agent():
    print("log before")     # added inside the loop by hand
    print("model call")
    print("log after")

agent()
```

It prints:

```text
log before
model call
log after
```

**Your guess:** How would you add code around the loop without editing the loop?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Middleware A, B and C are listed in this order. In which order do their after_model hooks run?" Options: A) A, then B, then C: the same as the list order. B) In a random order, different on every run. C) C, then B, then A: the reverse of the list order. D) Only the first middleware in the list runs them. Right: C. Hint: think of putting on two coats, then taking them off.

Middleware is code that runs around the steps of the loop. You pass a list to `create_agent`. `before_*` hooks run first to last, `after_*` hooks run last to first, and `wrap_*` hooks nest, with the first one outermost.

### More detail (only if the learner asks)

A developer wants three small things from her agent: print a line before every model call, measure how long each tool takes, and put today's date in the system prompt. Without middleware she must open the agent loop and edit it, and the next feature means editing it again. **Middleware** solves this. It is code that runs around the steps of the loop, without changing the loop itself. You hand `create_agent` a list in the `middleware` parameter:

    create_agent(model, tools=tools, middleware=[first, second, third])

In the Your First Agent lesson you saw the loop: call the model, run tools, repeat. Middleware has hooks at each point of that loop.

### Two kinds of hooks
**Node hooks** run at one moment, one after another:

| Hook | When it runs |
| --- | --- |
| `before_agent` | Once, when the run starts |
| `before_model` | Before every model call |
| `after_model` | After every model call |
| `after_agent` | Once, when the run ends |

A node hook gets the `state` (the data of the run, such as the messages) and a `runtime`. It returns `None` (change nothing) or a dictionary that updates the state.

**Wrap hooks** surround one call, and they control it:

| Hook | It surrounds |
| --- | --- |
| `wrap_model_call` | Each model call |
| `wrap_tool_call` | Each tool call |

A wrap hook gets a `request` and a `handler`. Calling `handler(request)` runs the real thing (the model, the tool, or the next middleware). Because you decide whether and how to call it, a wrap hook can retry, skip, change the request, time it, or catch an error. For tools, `request.tool_call` is the model's request: a dictionary with `name`, `args` and `id`.

### Writing a hook: decorators
The quickest way is a decorator on a plain function. They come from `langchain.agents.middleware`:

    @before_model
    def log(state: AgentState, runtime: Runtime) -> dict | None: ...

    @wrap_tool_call
    def timing(request, handler): ...

`AgentState` comes from `langchain.agents` and `Runtime` from `langgraph.runtime`. There is also `@dynamic_prompt`: your function gets the request and returns a **string**, which becomes the system prompt for that model call. It runs before every call, so the prompt can use fresh facts, such as today's date, the user's name or the user's plan. The function must return the whole prompt, not just an addition.

### Writing a hook: a class
When one middleware needs several hooks, or settings of its own, subclass `AgentMiddleware` and write methods named like the hooks (`before_model(self, state, runtime)` and so on). Each middleware has a name, which is its class name by default. The agent refuses two middleware with the same name, so two instances of one class need different names.

### The order rules
With a list `[A, B, C]`:

- `before_*` hooks run **first to last**: A, B, C.
- `after_*` hooks run **last to first**: C, B, A.
- `wrap_*` hooks **nest**: A wraps B, which wraps C, which wraps the real call. The first in the list is the outermost.

This matters a lot later: a retry must be inside a fallback, a filter must run before a tool.

### Good habits
Keep each middleware small and about one job. Do not let a middleware crash the agent: catch your own errors. Put the plain logic in plain functions and test those, as we do here with `describe_reply`. LangChain also ships ready-made middleware for common jobs, and the next lessons use them.

### Also worth knowing
The node hooks are `before_agent`, `before_model`, `after_model` and `after_agent`. The wrap hooks `wrap_model_call` and `wrap_tool_call` get a `request` and a `handler`, so they can retry, skip, change or time a call. There are decorators too, such as `@before_model` and `@dynamic_prompt`. Keep each middleware small and do not let it crash the agent.

### From the course's full project
Experiments: run two tracers and compare the printed order with your guess. Change only the dynamic prompt. The loop did not change, only a hook did.

## Code
Teacher note: Show the code. Ask: "In which order will the four lines print?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import AgentMiddleware

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

class Tracer(AgentMiddleware):
    def __init__(self, label):
        super().__init__()
        self.label = label

    @property
    def name(self):
        return f"Tracer{self.label}"

    def before_model(self, state, runtime):
        print("before", self.label)

    def after_model(self, state, runtime):
        print("after", self.label)

model = FakeModel(messages=iter([AIMessage("hi")]))
agent = create_agent(model, middleware=[Tracer("A"), Tracer("B")])
agent.invoke({"messages": [{"role": "user", "content": "hello"}]})
```

Expected:

```text
before A
before B
after B
after A
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: each middleware has a name, which is its class name by default. Do not show the answer below until they have tried twice.

Without the `name` property both tracers are called `Tracer`, and the agent refuses two middleware with one name.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import AgentMiddleware

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

class Tracer(AgentMiddleware):
    def __init__(self, label):
        super().__init__()
        self.label = label

    def before_model(self, state, runtime):
        print("before", self.label)

    def after_model(self, state, runtime):
        print("after", self.label)

model = FakeModel(messages=iter([AIMessage("hi")]))
try:
    create_agent(model, middleware=[Tracer("A"), Tracer("B")])
    print("agent built")
except AssertionError as error:
    print(error)
```

It prints:

```text
Please remove duplicate middleware instances.
```

Answer (for the teacher):

```python
@property
def name(self):
    return f"Tracer{self.label}"
```

With the fix it prints:

```text
agent built
```

## Wrap
Teacher note: Ask: "Why do after hooks run in reverse order?" One line from them. Then this teaser: "The next lesson keeps long conversations under control."
