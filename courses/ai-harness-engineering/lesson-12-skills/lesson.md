# Lesson 12: Skills: Teaching Your Agent New Know-How

Goal: Package know-how in small folders that your agent loads only when a task needs it.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

A developer adds how to write a status report to her system prompt. Then how to review code, write release notes, answer customer emails, read a spreadsheet. After two months the prompt is forty pages long. Every call carries all forty pages, even for "what does config.py do?".

Teacher note (question): The instructions grew to forty pages. What would you guess is better? A) Keep labelled folders and open the one needed B) Send all pages every time C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Put each job in its own folder with a one-line label; show the labels always, open a folder only when the job matches.

## Concept

The agent is slower and costs more. Every single call now carries all forty pages. She fixes it by putting each job in its own folder.

A **skill** is a folder with a file called `SKILL.md`: a short header with a name and a description, then instructions. Loading happens in layers, called **progressive disclosure**: first only the labels, then the instructions when a task matches, then extra files when needed.

A skill is not a seventh part of the harness. It manages context and tools. The description is the most important line you will write.

**Making a real skill.** One of her folders looks like this: `skills/report-writing/SKILL.md`. The file starts with a header between two `---` lines, written as `key: value` pairs (a format called YAML). The instructions follow.

    ---
    name: report-writing
    description: Writes a status report. Use when asked for progress.
    ---
    Write 3 lines: Done, Next, Blocked.

Your program reads the header of every skill at the start:

    from pathlib import Path

    skills = {}
    for file in Path("skills").glob("*/SKILL.md"):
        _, header, body = file.read_text(encoding="utf-8").split("---", 2)
        info = dict(line.split(": ", 1)
                    for line in header.strip().splitlines())
        skills[info["name"]] = (info["description"], body.strip())

This gives the same `skills` dictionary that the Code part types by hand. This simple reader handles one-line values only. For full YAML, use `yaml.safe_load(header)` from the `pyyaml` package. A file with no header makes the split line fail with `ValueError`.

For the third layer, add a `read_skill_file` tool that reads one named file inside the skill's folder. Protect it with the path fence from "Safety and Sandboxing".

### Go deeper (only if the learner asks)
Anthropic introduced Agent Skills in October 2025, and in December 2025 published the format as an open standard, so other agents can use the same folders.

How is a skill different from things you already know? A **tool** ("Tool Design") is an action the model can ask for. **MCP** ("MCP") is how tools are connected. The **system prompt** ("Prompt Engineering") is always there. **Memory** ("Memory and State") is what happened before. A skill is know-how: instructions and resources for one kind of job, which sit on the shelf until needed.

The idea that makes skills work is loading in layers, called **progressive disclosure**.

**Layer 1: the label.** At the start, the agent sees only each skill's name and description. The open standard puts this at roughly 100 tokens per skill. Fifty skills cost a few thousand tokens, not forty pages.

**Layer 2: the instructions.** When the agent decides a task matches a skill, it loads the whole `SKILL.md`. The standard suggests keeping it under 5,000 tokens, and under 500 lines.

**Layer 3: the extra files.** If the instructions point to another file, such as a format guide, the agent loads that only when it reaches that point. Scripts can be even cheaper: an agent that can run code can use a script without reading it into its context at all.

This is the "Context Engineering" rule again: the smallest set of information that makes the right action likely.

The **name** is at most 64 characters, uses only lowercase letters, numbers and hyphens, does not start or end with a hyphen, has no two hyphens in a row, and must be the same as the folder name. So `report-writing` is fine, and `Report_Writing` is not.

The agent reads only the description to decide whether to load the skill. So it must say two things: what the skill does, and when to use it.

Teacher note (question): What does the agent see about a skill before it decides to load it? A) The whole folder B) Only the name and description C) Nothing D) Only the scripts
Teacher note (hint): Think of the label on a folder. Then ask instead: "If it read every skill in full first, what would you have saved?"
Teacher note (answer): B. Only the name and description.

## Code

Loading in layers with a real model. It sees only the labels, then asks for the skill it needs.

Setup is the same as in "What Is a Harness?": `pip install openai` and your key in `NVIDIA_API_KEY`.

```python
import json, os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

def tool(name, description, *inputs):
    return {"type": "function", "function": {
        "name": name, "description": description,
        "parameters": {"type": "object", "required": list(inputs),
                       "properties": {i: {"type": "string"} for i in inputs}}}}

skills = {
    "report-writing": ("Use when asked for a status report.",
                       "Write 3 lines: Done, Next, Blocked."),
    "code-review": ("Use when asked to review code.",
                    "List bugs first, one per line."),
}
labels = "\n".join(f"{n}: {d}" for n, (d, _) in skills.items())
messages = [{"role": "system", "content": "Load a skill if one fits.\n" + labels},
            {"role": "user", "content": "Status report: login done, reset next."}]
tools = [tool("load_skill", "Load the instructions of one skill.", "name")]

msg = ask(messages, tools=tools)
if msg.tool_calls:
    call = msg.tool_calls[0]
    name = json.loads(call.function.arguments)["name"]
    print("loaded:", name)
    messages += [msg.model_dump(exclude_none=True),
                 {"role": "tool", "tool_call_id": call.id,
                  "content": skills.get(name, ("", "No such skill"))[1]}]
    msg = ask(messages, tools=tools)
print(msg.content)
```

How to read it:

- `skills` maps a name to a short label and the full instructions.
- `labels` is all the model sees at first.
- `load_skill` is how the model asks for one set of instructions.
- Your program returns the body as the tool result, then calls again.

The sample answers only the first request, `msg.tool_calls[0]`. In your own loop, answer every request with its own `tool` message, or the API refuses the next call.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
loaded: report-writing
Done: login
Next: password reset
Blocked: nothing
```

Teacher note (question): Which skill will the model load for this request?
Teacher note (hint): Compare the request with the two descriptions.
Teacher note (answer): report-writing.

## Wrap

You wrote these skills yourself, so you trust them. What about a skill you downloaded? Next, "Skills in Practice".

### Go deeper (only if the learner asks)
Not everything should be a skill. A rule the agent needs on every single call belongs in the system prompt. A one-time instruction belongs in the goal. A fact about what happened belongs in memory. A new action belongs in a tool. Use a skill for know-how that is repeated, needs several steps or files, and is only needed for some jobs. If you have only one or two such jobs, a skill may be more folders than you need. A longer system prompt is simpler, and you can move to skills when it starts to hurt.

- Poor: "Helps with reports."
- Good: "Writes a short, checkable status report about the files in a folder. Use when the person asks for a report, a summary of the project, or a status update, not for a single quick question."

The poor one cannot tell the agent when to load it, or when not to. The good one even says what it is not for. The standard also has optional fields such as `license`, `compatibility` and `metadata`. You do not need them here.

Teacher note (question): In one line: why is the description the most important line of a skill?
Teacher note (hint): What is the only thing read before the decision?
Teacher note (answer): The agent decides whether to load the skill from the description alone.
