# Lesson 13: Human Approval

Goal: pause the agent before a risky action, so a person can approve, edit or reject it.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Meena tells the agent: "Clean up my workspace." The agent has a delete tool and picks the wrong file. A deleted file does not come back. Reading is harmless; deleting, sending an email or paying money is not.

```python
files = ["notes.md", "scratch.txt"]
model_choice = "notes.md"       # the model picked the wrong one

files.remove(model_choice)
print(files)
```

It prints:

```text
['scratch.txt']
```

**Your guess:** How would you stop this without removing the tool?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "After a person decides, what do you send to resume the paused agent?" Options: A) A Command with one decision per action, on the same thread. B) A new agent with the same tools and the same question. C) The original question again, but on a brand new thread. D) Nothing at all, because a paused agent resumes on its own. Right: A. Hint: the pause is saved on a thread, so you continue that thread.

Human-in-the-loop: `HumanInTheLoopMiddleware` pauses the run before a risky tool. It needs a checkpointer and a thread id. You continue with `Command(resume=...)`, one decision per action: approve, edit or reject.

### More detail (only if the learner asks)

One day Meena tells the agent: "Clean up my workspace." The agent has a `delete_file` tool, and it picks the wrong file. A deleted file does not come back. Reading a file is harmless. Deleting, sending an email or paying money is not. For the risky tools you want the agent to **stop and ask a person** first. This is **human-in-the-loop**.

### How a pause works
LangGraph, the layer under your agent, can **interrupt** a run: it saves the whole state, stops, and lets the program continue much later (even in another process) from the same point. That is why two things are required: a **checkpointer** to save the state, and a **thread id** to find it again. The same two things you used for short-term memory.

### The middleware: HumanInTheLoopMiddleware
It comes from `langchain.agents.middleware`. Its main parameter is `interrupt_on`, a dictionary from a tool name to a rule:

    HumanInTheLoopMiddleware(interrupt_on={
        "delete_file": {"allowed_decisions": ["approve", "edit", "reject"]},
        "read_file": False,
    })

- A dictionary with `allowed_decisions` means: pause and ask. The list says which answers the person may give: `approve`, `edit`, `reject`, and `respond` (for tools where a human acts as the tool, such as an "ask the user" tool).
- `True` means pause, and allow all decisions.
- `False` means never pause for this tool. A tool that is not listed also runs without a pause.
- `description` (a string, or a function) sets the text shown to the reviewer.
- `interrupt_mode`: by default the run pauses once per model turn, and all the risky calls of that turn come together. With `interrupt_mode="per_call"` it pauses once per tool call. The LangChain docs recommend the per-call mode for new agents, and say it will become the default. We use the default, because the code is simpler.

### What happens at a pause
1. The model proposes tool calls.
2. The middleware checks `interrupt_on`. If a call needs approval, it builds a request (a list of `action_requests`, each with a `name`, `args` and a description) and calls `interrupt`.
3. `agent.invoke(...)` returns, and the run is paused. The pending actions are in the saved state: `agent.get_state(config).interrupts`. Each interrupt has a `.value` that holds the `action_requests`.
4. You show them to a person and collect decisions.

### How to resume
You continue the same thread by sending a `Command` (from `langgraph.types`) with the decisions:

    agent.invoke(Command(resume={"decisions": [decision1, decision2]}), config)

You must give **one decision per action, in the same order** as the actions in the request. The three main decisions look like this:

| Decision | Shape | What happens |
| --- | --- | --- |
| Approve | `{"type": "approve"}` | The tool runs as the model asked |
| Edit | `{"type": "edit", "edited_action": {"name": "...", "args": {...}}}` | The tool runs with YOUR arguments instead |
| Reject | `{"type": "reject", "message": "why"}` | The tool does not run, and the message goes back to the model as the reason, so it can change its plan |

Newer LangChain versions can also return an object from `invoke` (the docs examples pass `version="v2"`), so our helper function reads the messages in both shapes.

### Designing it well
Ask only for the risky tools, or people stop reading and click "approve" without thinking. Show the exact arguments. A reject message is useful, because the model reads it. And approval does not replace the other defenses: our file tools still have the workspace fence, so even an approved `../outside.txt` is refused.

### Also worth knowing
In `interrupt_on`, `True` allows all decisions, `False` never pauses, and `allowed_decisions` lists the answers allowed. A reject message goes back to the model. Ask only for risky tools, or people stop reading. Approval does not replace other defences such as a fence around the folder. The LangChain docs recommend `interrupt_mode="per_call"` for new agents.

### From the course's full project
In the project, the risky tools `write_file` and `delete_file` are listed in `RISKY_TOOLS`, which keeps them apart from the safe `TOOLS`. Experiments: reject an action and read the answer: it had to change its plan. Approve a path outside the folder: the fence still refuses, so approval is one layer, not the only one.

## Code
Teacher note: Show the code. Ask: "What will be printed before and after the approval?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

files = ["notes.md", "scratch.txt"]

@tool
def delete_file(path: str) -> str:
    """Delete one file."""
    files.remove(path)
    return f"deleted {path}"

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "delete_file", "args": {"path": "scratch.txt"}, "id": "1"}]),
    AIMessage("Done.")]))
agent = create_agent(model, tools=[delete_file], checkpointer=InMemorySaver(),
                     middleware=[HumanInTheLoopMiddleware(interrupt_on={"delete_file": True})])
config = {"configurable": {"thread_id": "1"}}

agent.invoke({"messages": [{"role": "user", "content": "Clean up."}]}, config)
print("paused:", files)
agent.invoke(Command(resume={"decisions": [{"type": "approve"}]}), config)
print("after:", files)
```

Expected:

```text
paused: ['notes.md', 'scratch.txt']
after: ['notes.md']
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: count the waiting actions. Do not show the answer below until they have tried twice.

The model now asks to delete two files in one turn. The program sends only one decision.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

files = ["notes.md", "scratch.txt"]

@tool
def delete_file(path: str) -> str:
    """Delete one file."""
    files.remove(path)
    return f"deleted {path}"

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "delete_file", "args": {"path": "scratch.txt"}, "id": "1"},
                              {"name": "delete_file", "args": {"path": "notes.md"}, "id": "2"}]),
    AIMessage("Done.")]))
agent = create_agent(model, tools=[delete_file], checkpointer=InMemorySaver(),
                     middleware=[HumanInTheLoopMiddleware(interrupt_on={"delete_file": True})])
config = {"configurable": {"thread_id": "1"}}

agent.invoke({"messages": [{"role": "user", "content": "Clean up."}]}, config)
actions = agent.get_state(config).interrupts[0].value["action_requests"]
decisions = [{"type": "reject", "message": "no"}]
try:
    agent.invoke(Command(resume={"decisions": decisions}), config)
except ValueError as error:
    print(error)
print(files)
```

It prints:

```text
Number of human decisions (1) does not match number of hanging tool calls (2).
['notes.md', 'scratch.txt']
```

Answer (for the teacher):

```python
decisions = [{"type": "reject", "message": "no"} for _ in actions]
```

With the fix it prints:

```text
['notes.md', 'scratch.txt']
```

## Wrap
Teacher note: Ask: "Why does resuming need the same thread?" One line from them. Then this teaser: "The next lesson adds filters for personal data and limits on cost."
