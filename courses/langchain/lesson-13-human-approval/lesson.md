# Lesson 13: Human Approval

Goal: pause the agent before a risky action, so a person can approve, edit or reject it.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** How would you stop this without removing the tool? A) Ask the model to be extra careful B) Make the program wait for a person before it runs a risky tool C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "After a person decides, how do you resume the paused agent?" Options: A) Start a new agent with the same question. B) Send a Command with one decision per action, on the same thread. C) Do nothing, it resumes on its own. Right: B. Hint: the pause is saved on a thread.

**Human-in-the-loop** means the agent stops before a risky action and a person decides. LangChain does this with `HumanInTheLoopMiddleware`. You list the risky tools, for example `interrupt_on={"delete_file": True}`. The agent needs a checkpointer and a thread id, so the pause can be saved and found again.

    model asks to delete -> PAUSE -> person decides -> Command(resume=...) -> tool runs, or not

Example: you answer `{"decisions": [{"type": "approve"}]}`. There is one decision for each waiting action: approve, edit or reject.

### Build it: ask the person
The Code sample approves everything. Here your program asks, one action at a time. `waiting` is the list of `action_requests`:

    decisions = []
    for action in waiting:
        print(action["name"], action["args"])
        if input("Allow? y/n ") == "y":
            decisions.append({"type": "approve"})
        else:
            why = input("Why not? ")
            decisions.append({"type": "reject", "message": why})
    agent.invoke(Command(resume={"decisions": decisions}), config)

If the number of decisions does not match the number of actions, you get a `ValueError`. If nothing paused, `interrupts` is empty, so check it before you read `[0]`.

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
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langchain.tools import tool
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
files = ["notes.md", "scratch.txt"]

@tool
def delete_file(path: str) -> str:
    """Delete one file."""
    files.remove(path)
    return f"deleted {path}"

agent = create_agent(model, tools=[delete_file], checkpointer=InMemorySaver(),
                     middleware=[HumanInTheLoopMiddleware(interrupt_on={"delete_file": True})])
config = {"configurable": {"thread_id": "1"}}

agent.invoke({"messages": [{"role": "user", "content": "Delete scratch.txt."}]}, config)
print("paused:", files)
waiting = agent.get_state(config).interrupts[0].value["action_requests"]
decisions = [{"type": "approve"} for _ in waiting]
agent.invoke(Command(resume={"decisions": decisions}), config)
print("after:", files)
```

How to read it:

- `interrupt_on` names the tool that must wait for a person.
- `checkpointer` and `thread_id` save the paused run.
- `action_requests` lists what is waiting, so there is one decision for each.
- `Command(resume=...)` continues the same thread.

One example run (your wording may differ):

```text
paused: ['notes.md', 'scratch.txt']
after: ['notes.md']
```

## Wrap
Teacher note: Ask: "Why does resuming need the same thread?" One line from them. Then this teaser: "The next lesson adds filters for personal data and limits on cost."
