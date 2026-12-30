# Lesson 18: Deep Agents

Goal: hand a big, multi-step job to a deep agent that plans, delegates and writes files.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install deepagents`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Meena asks for a report: compare the return rules for three products and list all shipping options. That is a job, not a question. A normal agent can lose track, forget a part, or fill its context with raw search results.

```python
job = ["tent rules", "stove rules", "boot rules", "shipping options"]
done = job[:2]                      # one long loop, no plan

print("forgotten:", [j for j in job if j not in done])
```

It prints:

```text
forgotten: ['boot rules', 'shipping options']
```

**Your guess:** What would help an agent finish a long job?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Compared with a plain create_agent agent, what does create_deep_agent add by default?" Options: A) A graphical interface for chatting with the agent in a browser. B) Free access to larger models without any API key. C) A to-do planning tool, virtual file tools, and the ability to use subagents. D) A built-in database that indexes all of your documents. Right: C. Hint: think about what you use for a long job: a list, a notebook, helpers.

Deep Agents is a separate package on top of LangChain. `create_deep_agent` adds a to-do planning tool, virtual file tools and subagents. The files live in the agent's state, not on your disk. Use it for long jobs, not quick questions.

### More detail (only if the learner asks)

Meena asks for a report: compare the return rules for three kinds of product and list all the shipping options. An agent from the Your First Agent lesson answers questions, but this is a **job**: several lookups, a plan, a written result. A normal agent can lose track, forget a part, or fill its context with raw search results. A **deep agent** is built for this kind of long job.

### What Deep Agents is
**Deep Agents** is a separate package (`pip install deepagents`) built on top of LangChain and LangGraph. It needs Python 3.11 or newer. Its main function, `create_deep_agent`, gives you a LangChain agent with several things already included:

- **Planning.** A to-do tool, so the agent writes a plan and ticks it off.
- **A file system.** Tools to list, read, write and edit files. By default these files live in a virtual file system inside the agent's state, so it can save notes and results without filling its context, and your real files are not touched.
- **Subagents.** A built-in `task` tool that hands a piece of work to a subagent. The subagent works in its own context and returns a result, which keeps the main agent's context clean. There is always a general-purpose subagent, and you can add your own.
- **Help with long contexts.** In current versions, tools and middleware that keep the context small, such as summarizing long conversations and saving large outputs to files (check the docs for the version you install).

### The function and its parameters
`create_deep_agent` accepts the parameters you know from `create_agent`, and more:

| Parameter | What it does |
| --- | --- |
| `model` | Any LangChain chat model object, or a model string |
| `tools` | Your own tools, added to the built-in ones |
| `system_prompt` | Your instructions. They are **added to** the default instructions, so write with them, not against them |
| `middleware` | Your own middleware (the Middleware lesson), added to the defaults |
| `subagents` | Your own subagents (see below) |
| `backend` | Where the files live: the default in-memory state, a real folder (`FilesystemBackend`), a store, or a `CompositeBackend` that sends some paths (like `/memories/`) to permanent storage |
| `skills`, `memory`, `permissions` | Skill folders to load on demand, memory files for the prompt, and rules for which files may be read or written. The docs describe each |
| `interrupt_on` | Human approval for chosen tools, like the Human Approval lesson |

A command-execution tool exists only when the backend is a **sandbox** that supports it. The default backend cannot run commands, which is the safe choice.

### Describing a subagent
A subagent is a dictionary: a `name`, a `description` (the main agent chooses by it), a `system_prompt`, its `tools`, and optionally its own `model` and `middleware`. If you leave out the model, it uses the main agent's model. For more complex cases you can pass a ready-made LangGraph graph as a `CompiledSubAgent`.

### When to use it, and when not
Use a deep agent for long jobs with many steps, plans, and results that should be saved: research, reports, large code changes. Do not use it for a quick question: it makes many more model calls, costs more, and needs a strong model that follows long instructions. A simple `create_agent` is better for simple work.

### Honest cautions
The package is still before version 1.0, so its API changes faster than LangChain's. Pin the version you tested and read the release notes before you upgrade. The file system and the subagents add power and add risk, so keep real file access narrow, and use `permissions` and `interrupt_on` when the agent can change real files. Everything from the Human Approval to Fault Tolerance lessons (approval, guardrails, retries) applies here as well.

### Also worth knowing
It needs Python 3.11 or newer (`pip install deepagents`) and is before version 1.0, so pin the version. `system_prompt` is added to the default instructions. A subagent is a dictionary with `name`, `description`, `system_prompt` and `tools`, and the built-in `task` tool calls it. `backend` chooses where files live, `permissions` and `interrupt_on` guard real files. Commands can run only with a sandbox backend.

### From the course's full project
In the project, the main agent hands lookups to a researcher subagent. The researcher is the only one with the document-search tool. Experiments: give it a very small job. Is that worth the extra calls? Remove the instruction to delegate: does the report keep its source file names?

## Code
Teacher note: Show the code. Ask: "Which tools will be called, and in what order?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from deepagents import create_deep_agent

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

def call(name, args, id):
    return AIMessage("", tool_calls=[{"name": name, "args": args, "id": id}])

model = FakeModel(messages=iter([
    call("write_todos", {"todos": [{"content": "write report", "status": "in_progress"}]}, "1"),
    call("write_file", {"file_path": "/report.md", "content": "Tents: 60 days."}, "2"),
    AIMessage("The report is in /report.md.")]))
agent = create_deep_agent(model=model)
result = agent.invoke({"messages": [{"role": "user", "content": "Write the report."}]})

print([c["name"] for m in result["messages"] if m.type == "ai" for c in m.tool_calls])
print(list(result["files"]))
```

Expected:

```text
['write_todos', 'write_file']
['/report.md']
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: the files are part of the result. Do not show the answer below until they have tried twice.

The agent says the report is written. Your program looks for it on disk and finds nothing.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from deepagents import create_deep_agent

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

def call(name, args, id):
    return AIMessage("", tool_calls=[{"name": name, "args": args, "id": id}])

model = FakeModel(messages=iter([
    call("write_todos", {"todos": [{"content": "write report", "status": "in_progress"}]}, "1"),
    call("write_file", {"file_path": "/report.md", "content": "Tents: 60 days."}, "2"),
    AIMessage("The report is in /report.md.")]))
agent = create_deep_agent(model=model)
result = agent.invoke({"messages": [{"role": "user", "content": "Write the report."}]})

try:
    print(open("report.md").read())
except FileNotFoundError:
    print("no report.md on disk")
```

It prints:

```text
no report.md on disk
```

Answer (for the teacher):

```python
print(result["files"]["/report.md"]["content"])
```

With the fix it prints:

```text
Tents: 60 days.
```

## Wrap
Teacher note: Ask: "Why is a virtual file system the safe default?" One line from them. Then this teaser: "The next lesson lets you draw the steps of a workflow yourself."
