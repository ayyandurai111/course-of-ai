# Lesson 4: Your First Agent

Goal: build an agent with create_agent and watch it run the loop you did by hand.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Remember running one tool by hand? Now the question needs two steps. This plain Python version handles only one. The steps the job needs are written out by hand.

```python
needed = ["list_files", "read_file"]   # the steps this question takes

done = []
if len(done) < len(needed):            # her program does this once
    done.append(needed[len(done)])

print("Ran:", done)
print("Left over:", needed[len(done):])
```

It prints:

```text
Ran: ['list_files']
Left over: ['read_file']
```

**Your guess:** How could this handle a job with any number of steps? A) Copy the `if` block once for each step B) Repeat the step again and again until nothing is left to do C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "When does the agent loop stop by itself?" Options: A) After it has called every tool one time; B) When the model answers without asking for a tool; C) After the first tool returns its result. Right: B. Hint: think about what the model does when it needs nothing more.

`create_agent` is that loop, already written. It calls the model, runs the tools it asks for, adds the results, and calls the model again. When the model answers without asking for a tool, the loop ends.

    model -> asks for a tool -> run it -> model -> asks for nothing -> stop

A **step limit** (`recursion_limit`) is the brake for a loop that never ends.

### More detail (only if the learner asks)

Remember the developer from the Tools lesson? She now has five tools and a question that needs four steps: list the files, search for a word, read one file, read another. Her hand-made loop needs a `for`, a list of messages, a lookup from tool name to function and a check for when to stop. It is not hard, but she would write it again for every project. `create_agent` is that loop, written once, tested by many people, and ready to use.

### create_agent
`create_agent` comes from `langchain.agents`. The parameters you will use:

| Parameter | What it does |
| --- | --- |
| `model` | The chat model (an object like ours), or a string such as `"provider:model-name"` |
| `tools` | The list of tools it may use. It can be empty |
| `system_prompt` | The agent's instructions, as text. Old tutorials call it `prompt`: that name is gone |
| `middleware` | A list of code that runs around the steps (the Middleware lesson and later) |
| `checkpointer` | Saves the conversation so the agent can remember (the Short-Term Memory lesson) |
| `response_format` | Makes the agent return typed data (the Structured Output lesson) |

There are more parameters, and the reference page lists them all. The function returns an agent object. You call it, you do not run a server.

### The loop it runs
The agent repeats these steps: call the model, and if the model asked for tools, run them and add the results as `ToolMessage`s. It stops when the model answers without asking for a tool. This is the same loop you did by hand, with the same messages.

### Calling the agent
The input is a dictionary with a list of messages under the key `"messages"`. The messages can be dictionaries or message objects:

    agent.invoke({"messages": [{"role": "user", "content": "your question"}]})

The result is also a dictionary, and `result["messages"]` holds the full list: your question, every tool request, every tool result and the final answer. The final answer is the content of the last message: `result["messages"][-1].content`.

### Watching the steps
`invoke` gives you only the end. To watch the work, use `agent.stream(input, stream_mode="updates")`. It gives you one chunk for each step, a dictionary like `{"model": {"messages": [...]}}` or `{"tools": {"messages": [...]}}`. The key is the name of the step (the model step or the tools step), and the value holds the new messages. Every message has a method `.pretty_print()` that shows it nicely. With `stream_mode="values"` you get the whole state after each step instead.

### The brake: recursion_limit
An agent can get stuck: for example, it keeps calling a tool that always fails. You set a limit with a second argument, the config:

    agent.invoke(input, config={"recursion_limit": 12})

Every step (a model call, or a run of tools) counts as one. When the limit is reached, LangChain raises `GraphRecursionError` (from `langgraph.errors`). Catch it and tell the user nicely. Always set your own limit. The Guardrails lesson shows middleware that limits the number of model calls and tool calls.

### Writing a system prompt
Keep it short and concrete: who the agent is, what to do first (for example, look before answering), where its facts must come from (only from the tools), and how long the answer should be. Do not write a long essay: a model follows a short, clear prompt better.

### From the course's full project
When the agent streams its steps, you see your question, the tool request, the tool result and the answer. These are the same messages you built by hand. Experiments: ask for simple maths. The loop ended at once, because the model asked for no tool. Ask for a file that does not exist. Watch the tool return its hint.

## Code
Teacher note: Show the code. Ask: "How many kinds of message will be printed?" Stop. Then they run it.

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

@tool
def list_files(path: str = ".") -> str:
    """List the files in a folder of the project."""
    return "app.py, notes.md"

agent = create_agent(model=model, tools=[list_files],
                     system_prompt="Look with your tools before you answer.")
question = {"messages": [{"role": "user", "content": "Which files are in this folder?"}]}
result = agent.invoke(question, config={"recursion_limit": 12})
for message in result["messages"]:
    message.pretty_print()
```

How to read it:

- `create_agent` gets the model, the tools and the instructions.
- `invoke` starts the loop with your question.
- `recursion_limit` stops the loop after 12 steps at most.
- `pretty_print` shows every message with a heading for its kind.

One example run (your wording and call id may differ):

```text
================================ Human Message =================================

Which files are in this folder?
================================== Ai Message ==================================
Tool Calls:
  list_files (call_2_0)
 Call ID: call_2_0
  Args:
    path: .
================================= Tool Message =================================
Name: list_files

app.py, notes.md
================================== Ai Message ==================================

The folder has app.py and notes.md.
```

## Wrap
Teacher note: Ask: "Why should every agent have a step limit?" One line from them. Then this teaser: "The next lesson makes the agent answer in data, not only text."
