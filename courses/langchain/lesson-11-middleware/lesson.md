# Lesson 11: Middleware

Goal: run your own code around every model call and tool call of the agent, using middleware.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** How could she add this without rewriting the loop for each feature? A) Keep adding lines inside the loop B) Give the loop fixed points where separate pieces of code can be plugged in C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Middleware A, B and C are listed in this order. In which order do their after_model hooks run?" Options: A) A, then B, then C: the same as the list order. B) In a random order, different on every run. C) C, then B, then A: the reverse of the list order. Right: C. Hint: think of putting on two coats, then taking them off.

**Middleware** is code that runs around the steps of the loop. You pass a list to `create_agent`. `before_*` hooks run first to last, `after_*` hooks run last to first, and `wrap_*` hooks nest, with the first one outermost.

    before A -> before B -> model -> after B -> after A

### Build it: your own middleware class
You know the hooks and their order. Now write a class in three steps:

1. Make a class from `AgentMiddleware`.
2. Add `__init__` for your settings. Call `super().__init__()` first, then keep each setting on `self`.
3. Add methods named like hooks. `self` is this object, so `self.limit` reads your setting.

Here is one of each kind:

    class Watch(AgentMiddleware):
        def __init__(self, limit):
            super().__init__()
            self.limit = limit

        def before_model(self, state, runtime):
            if len(state["messages"]) > self.limit:
                print("long chat")

        def wrap_tool_call(self, request, handler):
            print("tool:", request.tool_call["name"])
            return handler(request)

Use it with `middleware=[Watch(10)]`. `state` holds the run's data and `runtime` holds things like the context. A node hook that returns nothing changes nothing. A wrap hook must return what `handler` gives back, or the result is lost.

A dynamic prompt is shorter, one function that returns text:

    from datetime import date
    from langchain.agents.middleware import dynamic_prompt

    @dynamic_prompt
    def today(request):
        return f"You help a shop. Today is {date.today()}."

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
Teacher note: Show the code. Ask: "In which order will the four before and after lines print?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.agents.middleware import AgentMiddleware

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

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
agent = create_agent(model, middleware=[Tracer("A"), Tracer("B")])
result = agent.invoke({"messages": [{"role": "user", "content": "Say hello."}]})
print(result["messages"][-1].text)
```

How to read it:

- `Tracer` is one middleware class with a hook before and a hook after each model call.
- `name` gives the two copies different names.
- The list in `middleware=` sets the order.
- The last line prints the model's answer.

One example run (the last line, the model's words, may differ):

```text
before A
before B
after B
after A
Hello!
```

## Wrap
Teacher note: Ask: "Why do after hooks run in reverse order?" One line from them. Then this teaser: "The next lesson keeps long conversations under control."
