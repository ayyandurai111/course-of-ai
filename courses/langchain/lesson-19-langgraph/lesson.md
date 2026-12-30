# Lesson 19: LangGraph

Goal: draw the steps of a workflow yourself as a graph, with state, nodes, edges and a loop.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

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

**Your guess:** How would you describe these steps so the check always happens?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "A node returns {"answer": "new"} for a state field with NO reducer. What happens to the old value?" Options: A) The new value is added to the end of the old one. B) The graph raises an error because the key already exists. C) Both values are kept together in a list. D) The new value replaces the old one (it overwrites). Right: D. Hint: no reducer means nothing tells the graph how to combine two values.

A LangGraph graph has state (shared data), nodes (functions that return only the keys they change) and edges (what runs next). A field is overwritten, unless a reducer such as `operator.add` combines it. A graph needs no model to be tested.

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
Teacher note: Show the code. Ask: "What will the final answer and log be?" Stop. Then they run it.

```python
import operator
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    answer: str
    attempts: int
    log: Annotated[list[str], operator.add]

def docs(state):
    n = state["attempts"] + 1
    text = "60 days (returns.md)" if n == 2 else "60 days"
    return {"answer": text, "attempts": n, "log": [f"try {n}"]}

def check(state):
    return "done" if "(" in state["answer"] else "again"

builder = StateGraph(State)
builder.add_node("docs", docs)
builder.add_edge(START, "docs")
builder.add_conditional_edges("docs", check, {"done": END, "again": "docs"})
graph = builder.compile()

result = graph.invoke({"answer": "", "attempts": 0, "log": []})
print(result["answer"], result["log"])
```

Expected:

```text
60 days (returns.md) ['try 1', 'try 2']
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: the state already counts the attempts. Do not show the answer below until they have tried twice.

Now the answer never names a source. The loop has no limit, so it runs until LangGraph stops it.

```python
import operator
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    answer: str
    attempts: int
    log: Annotated[list[str], operator.add]

def docs(state):
    n = state["attempts"] + 1
    text = "60 days (returns.md)" if n == 99 else "60 days"
    return {"answer": text, "attempts": n, "log": [f"try {n}"]}

def check(state):
    return "done" if "(" in state["answer"] else "again"

builder = StateGraph(State)
builder.add_node("docs", docs)
builder.add_edge(START, "docs")
builder.add_conditional_edges("docs", check, {"done": END, "again": "docs"})
graph = builder.compile()

from langgraph.errors import GraphRecursionError
try:
    result = graph.invoke({"answer": "", "attempts": 0, "log": []}, {"recursion_limit": 10})
    print(result["answer"], result["log"])
except GraphRecursionError:
    print("stuck in the loop")
```

It prints:

```text
stuck in the loop
```

Answer (for the teacher):

```python
return "done" if "(" in state["answer"] or state["attempts"] >= 2 else "again"
```

With the fix it prints:

```text
60 days ['try 1', 'try 2']
```

## Wrap
Teacher note: Ask: "Why does every loop need a limit?" One line from them. Then this teaser: "The next lesson shows the answer while it is being written."
