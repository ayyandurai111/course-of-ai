# Lesson 19: LangGraph

Goal: draw the steps of a workflow yourself as a graph, with state, nodes, edges and a loop.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

The shop wants a fixed process: classify the question, send it to a specialist, check that the answer names its source, and try again if it does not. You do not want the model to decide whether to check.

```python
def answer(attempt):
    return "60 days" if attempt == 1 else "60 days (returns.md)"

text = answer(1)
if "(" not in text:
    text = answer(2)
print(text)
```

It prints:

```text
60 days (returns.md)
```

**Your guess:** How would you make sure the check always happens? A) Ask the model in the prompt to check itself B) Draw the steps in code, with the check as its own step C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "A node returns {\"answer\": \"new\"} for a state field with NO reducer. What happens to the old value?" Options: A) The new value is added to the old one. B) The graph raises an error. C) The new value replaces the old one. Right: C. Hint: no reducer means nothing tells the graph how to combine two values.

A **LangGraph** graph is a workflow that you draw in code. It has **state** (shared data), **nodes** (functions that return only the keys they change) and **edges** (what runs next).

    START -> docs -> check -> source named? END : docs again

Example: a node returns `{"answer": "60 days"}` and the old answer is **overwritten**. A field with a reducer, such as `operator.add` on a list, adds the new items instead. Your code, not the model, decides the path.

### More detail (only if the learner asks)

A `create_agent` agent decides its own steps. Often that is right. But say the shop wants a fixed process: classify the question, send it to the right specialist, check that the answer names its source, and try again if it does not. You do not want the model to decide whether to check, you want the check to always happen. For that you write the steps yourself with **LangGraph**, the framework your agents already run on. A `create_agent` agent is a ready-made graph, and now you build your own.

### The three parts of a graph
1. **State.** The data shared by all steps. A snapshot you can read and update.
2. **Nodes.** Functions. A node receives the state and returns **only the keys it wants to change**.
3. **Edges.** The transitions that decide which node runs next.

### State
You describe the state with a `TypedDict`:

    class State(TypedDict):
        question: str
        answer: str
        log: Annotated[list[str], operator.add]

A field normally **overwrites**: when a node returns `{"answer": "x"}`, the old answer is replaced. A field with a **reducer** combines instead. `Annotated[list[str], operator.add]` appends the new list to the old one. For chat messages there is a ready-made reducer, `add_messages` (from `langgraph.graph.message`), which also matches messages by id.

### Building the graph
Everything comes from `langgraph.graph`:

- `StateGraph(State)` starts a builder for your state.
- `add_node("name", function)` adds a node.
- `add_edge("a", "b")` always goes from `a` to `b`. `START` and `END` are the special entry and exit.
- `add_conditional_edges("a", router_function, {"key": "node", ...})` calls `router_function(state)` after `a` runs, and the key it returns picks the next node. A mapping from keys to node names makes the diagram readable. The target can be `END`, and it can be the node itself, which makes a **loop**.
- `compile(checkpointer=...)` finishes the graph. It checks the structure (for example, a node nobody can reach) and is where a checkpointer goes. You must compile before you run it.

Two rules from the docs: for each node, use **either** normal edges **or** conditional routing, not both, or both paths may run. And if a node has several normal edges going out, the targets run **in parallel** in the next step.

### Running it
`graph.invoke(input_state)` runs to the end and returns the final state. `graph.stream(input_state, stream_mode="updates")` gives one chunk for each node that ran, as `{node name: its update}`, which shows the path. With a checkpointer and a thread id (the Short-Term Memory lesson), every step is saved as a **checkpoint**. `graph.get_state_history(config)` lists them, so you can look back at any earlier moment. This is the base of "time travel": you can replay from a saved checkpoint.

### Other tools you will meet
`Command` lets a node update the state and choose the next node in one return. `Send` starts several runs of a node for fan-out (for example, one per document). `interrupt()` pauses for a human, the same mechanism as the Human Approval lesson. And `graph.get_graph().draw_mermaid()` prints the graph as a diagram.

### Choosing between create_agent and a graph
Use `create_agent` for open-ended work where the model chooses the tools. Use a graph when the **steps are known**: fixed order, a check that must always happen, a loop with a limit, branches you want to see. You can also mix them: a node of a graph can call an agent, as ours do. And keep the decisions (the routing functions) as plain Python, because then you can test them without a model.

### Also worth knowing
`compile(checkpointer=...)` checks the graph and saves every step, so `get_state_history` can look back. Use either normal edges or conditional routing for a node, not both. `Command` updates and routes in one return, `Send` fans out and `interrupt()` pauses. Use `create_agent` for open work and a graph when the steps are known.

### From the course's full project
In the project's graph, the documents node loops back to itself until its answer names a source or the retry limit is reached. A loop that can run forever is a bug, so every loop needs a limit.

## Code
Teacher note: Show the code. Ask: "Who decides whether the docs node runs a second time: the model or your code?" Stop. Then they run it.

```python
import operator
import os
from typing import Annotated, TypedDict
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
class State(TypedDict):
    answer: str
    attempts: int
    log: Annotated[list[str], operator.add]

def docs(state):
    n = state["attempts"] + 1
    rule = "End with the source (returns.md)." if n > 1 else "Be short."
    reply = model.invoke(f"Fact from returns.md: tents, 60 days. How long? {rule}")
    return {"answer": reply.text, "attempts": n, "log": [f"try {n}"]}

def check(state):
    return "done" if "(returns.md)" in state["answer"] or state["attempts"] >= 3 else "again"

builder = StateGraph(State)
builder.add_node("docs", docs)
builder.add_edge(START, "docs")
builder.add_conditional_edges("docs", check, {"done": END, "again": "docs"})
graph = builder.compile()

result = graph.invoke({"answer": "", "attempts": 0, "log": []})
print(result["answer"], result["log"])
```

How to read it:

- `State` lists the shared data, and `log` has a reducer.
- `docs` calls the model and returns only what it changes.
- `check` is plain code that picks the next step.
- `attempts >= 3` is the limit of the loop.

One example run (your wording may differ):

```text
60 days (returns.md) ['try 1', 'try 2']
```

## Wrap
Teacher note: Ask: "Why does every loop need a limit?" One line from them. Then this teaser: "The next lesson shows the answer while it is being written."
