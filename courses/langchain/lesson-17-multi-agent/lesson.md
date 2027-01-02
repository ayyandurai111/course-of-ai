# Lesson 17: Multi-Agent

Goal: split a job between specialist agents, with a supervisor that calls them like tools, or a router that picks one.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Your agent has tools for files, documents, memory and notes. Each new tool makes the choice harder for the model, and one long prompt has to explain everything.

```python
tools = ["read_file", "search_docs", "remember", "add_note", "delete_file"]

print("one prompt must explain", len(tools), "tools")
```

It prints:

```text
one prompt must explain 5 tools
```

**Your guess:** How would you split this up? A) Put everything into one longer prompt B) Give each job to its own helper with only its own tools C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "In the subagents pattern, what does the supervisor see of a subagent's work?" Options: A) Every message and tool call the subagent made. B) Only the subagent's final message. C) Only the subagent's tool list. Right: B. Hint: think about what the wrapper function returns.

In a **multi-agent** design each job goes to a **specialist agent** with its own short prompt and tools. With **subagents**, a main agent (the **supervisor**) calls each specialist as if it were a tool. With a **router**, one cheap step picks a specialist.

    user -> supervisor -> ask_docs_agent(question) -> docs agent -> final message back

Example: you wrap `docs_agent.invoke(...)` in a function with `@tool`. The supervisor sends a question and gets back only the specialist's final message, so the result must be in it.

### Build it: a router
You saw the supervisor in code. A router is a class, one model call and a dictionary. `docs_agent` and `files_agent` are two agents you made:

    from typing import Literal
    from pydantic import BaseModel

    class Route(BaseModel):
        team: Literal["docs", "files"]

    router = model.with_structured_output(Route, method="function_calling")
    agents = {"docs": docs_agent, "files": files_agent}

    def answer(question):
        team = router.invoke(f"Which team handles this? {question}").team
        result = agents[team].invoke(
            {"messages": [{"role": "user", "content": question}]})
        return result["messages"][-1].text

`method="function_calling"` asks for the structure through a tool call, which more models support. If the model makes no such call, `router.invoke` returns `None`, so check for it.

### More detail (only if the learner asks)

Our agent now has tools for files, for documents, for memory and for notes. Each new tool makes the choice harder for the model, and one long prompt has to explain everything. A different design gives each job to a **specialist agent** with its own short prompt and only its own tools. Then something has to decide who does what. The LangChain docs describe five patterns:

| Pattern | The idea |
| --- | --- |
| **Subagents** | A main agent (the supervisor) calls specialists as tools. All routing passes through the main agent |
| **Handoffs** | Agents pass control to each other through tool calls. The behavior depends on the state, so it suits a conversation that moves through stages |
| **Skills** | One agent loads specialized prompts and knowledge on demand |
| **Router** | A routing step picks a specialist, or several in parallel, and the results are combined |
| **Custom workflow** | You draw the steps yourself with LangGraph (the next lessons) |

The docs also compare the cost. For a simple one-shot request, handoffs, skills and a router need about three model calls, and subagents need four, because every result flows back through the main agent. In return the supervisor keeps central control, and each subagent sees only what it needs. We build the two patterns you can see most clearly: subagents and router.

### Pattern 1: a subagent is an agent wrapped as a tool
You build a normal agent with `create_agent`, then wrap it in a function decorated with `@tool`. The decorator takes the tool name and a description:

    @tool("ask_docs_agent", description="Ask the documents specialist ...")
    def ask(question: str) -> str:
        result = subagent.invoke({"messages": [...]})
        return the last message of result

The supervisor is another `create_agent` whose `tools` are these wrappers. It decides which specialist to call and with what question, may call several in one turn, and combines the answers. These are the points to know, and all of them come from the docs:

- **Name and description steer the routing.** The supervisor picks a subagent only from them, so write them as carefully as a prompt.
- **The subagent sees only the question you send.** It does not see the main conversation. This isolates its context, but the supervisor must write complete questions.
- **The supervisor sees only the subagent's final message.** All the subagent's searches and tool calls stay hidden. A common mistake is a subagent that does the work but forgets to put the result in its final answer.
- **Calls are synchronous by default.** The supervisor waits for each subagent.
- **One tool per agent, or one dispatch tool.** A tool for each subagent gives you the most control over inputs and outputs. A single tool that takes the subagent's name as an argument is shorter when you have many. We use one tool per agent.

### Pattern 2: a router
A router has no loop. One cheap step classifies the question, and then the chosen specialist answers. We do the classification with structured output from the Structured Output lesson: a `Route` class with a `Literal` field, and `model.with_structured_output(Route)`. It makes fewer model calls than a supervisor and is easy to understand, but the specialists never talk to each other and a question about two topics needs extra work.

### Choosing
Use **one agent** while the tools are few and the prompt is short. Use a **router** when questions fall into clear groups. Use a **supervisor** when one question may need several specialists. Use **handoffs** when the conversation passes through stages. Every extra agent adds model calls, cost and things that can break, so split only when it helps. Limits (the Guardrails lesson) and tracing (the Tracing lesson) matter more with several agents.

### Also worth knowing
The LangChain docs describe subagents, handoffs, skills, routers and custom workflows. The subagent sees only the question you send, so it must be complete. Name and description steer the routing. A router can be `model.with_structured_output(Route)` with a `Literal` field. Every extra agent adds calls and cost, so split only when it helps.

### From the course's full project
Experiments: ask a two-part question and a one-part question. Does it call exactly the ones it needs? Then make one tool description vague. This is how much the description steers the routing.

## Code
Teacher note: Show the code. Ask: "Which agent writes the text that is printed after 'supervisor sees:'?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.tools import tool

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
docs_agent = create_agent(model, system_prompt="Shop fact: tents can be returned within 60 days.")

@tool("ask_docs_agent", description="Ask the documents specialist a full question.")
def ask_docs(question: str) -> str:
    result = docs_agent.invoke({"messages": [{"role": "user", "content": question}]})
    return result["messages"][-1].text

supervisor = create_agent(model, tools=[ask_docs],
                          system_prompt="Ask the documents specialist before you answer.")
result = supervisor.invoke({"messages": [{"role": "user", "content": "Tent returns?"}]})
print("supervisor sees:", result["messages"][-2].text)
print("answer:", result["messages"][-1].text)
```

How to read it:

- `docs_agent` is a normal agent with its own instructions.
- `@tool` wraps it, so the supervisor can call it.
- The wrapper returns the last message of the specialist.
- `messages[-2]` is the tool result that the supervisor read.

One example run (your wording may differ):

```text
supervisor sees: Tents can be returned within 60 days.
answer: You have 60 days to return a tent.
```

## Wrap
Teacher note: Ask: "Why must the specialist's result be in its final message?" One line from them. Then this teaser: "The next lesson hands a long job to an agent that plans for itself."
