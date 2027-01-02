# Lesson 18: Deep Agents

Goal: hand a big, multi-step job to a deep agent that plans, delegates and writes files.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai deepagents`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** What would help an agent finish a long job? A) One longer prompt with every detail B) A to-do list, a place to save notes and helpers C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "Compared with a plain create_agent agent, what does create_deep_agent add by default?" Options: A) A chat window in a browser. B) Free larger models without any API key. C) A to-do planning tool, virtual file tools and subagents. Right: C. Hint: think about what you use for a long job: a list, a notebook, helpers.

A **deep agent** is an agent built for long jobs. **Deep Agents** is a separate package on top of LangChain (`pip install deepagents`). Its function `create_deep_agent` adds a to-do planning tool, virtual file tools and subagents.

    job -> write_todos -> work -> write_file /report.md -> answer

Example: the agent saves its report as `/report.md`. That file lives in the agent's state, under `result["files"]`, not on your disk. Use it for long jobs, not quick questions.

### Build it: a subagent and real files
A subagent is the dictionary described below. `search_docs` is a tool you wrote:

    researcher = {
        "name": "researcher",
        "description": "Looks up shop rules.",
        "system_prompt": "Answer with the rule and its source.",
        "tools": [search_docs],
    }
    agent = create_deep_agent(model=model, subagents=[researcher])

After a run, read a virtual file with `result["files"]["/report.md"]["content"]`. To write real files instead, choose a folder:

    from deepagents.backends import FilesystemBackend

    backend = FilesystemBackend(root_dir="work", virtual_mode=True)
    agent = create_deep_agent(model=model, backend=backend)

`virtual_mode=True` keeps paths inside `work`. Then the files are on your disk, and `result["files"]` does not hold them.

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
Teacher note: Show the code. Ask: "Where will /report.md be: on your disk or in the result?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from deepagents import create_deep_agent

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
agent = create_deep_agent(model=model)
task = "Plan with write_todos, then save 'Tents: 60 days.' to /report.md."
result = agent.invoke({"messages": [{"role": "user", "content": task}]})

print([c["name"] for m in result["messages"] if m.type == "ai" for c in m.tool_calls])
print(list(result["files"]))
print(os.path.exists("report.md"))
```

How to read it:

- `create_deep_agent` takes a model, like `create_agent`.
- The to-do and file tools are built in, so none are passed.
- The first print lists the tools the model asked for.
- `result["files"]` is the virtual file system.

One example run (your wording may differ):

```text
['write_todos', 'write_file']
['/report.md']
False
```

## Wrap
Teacher note: Ask: "Why is a virtual file system the safe default?" One line from them. Then this teaser: "The next lesson lets you draw the steps of a workflow yourself."
