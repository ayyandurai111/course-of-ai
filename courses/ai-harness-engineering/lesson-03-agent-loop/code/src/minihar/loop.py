# loop.py  (Lesson 3: the agent loop)
import json
import os

from minihar import config, llm

MAX_STEPS = 10

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "list_files",
            "description": "List the files in a folder of the workspace. Use '.' for the workspace folder itself.",
            "parameters": {
                "type": "object",
                "properties": {"path": {"type": "string", "description": "Folder path"}},
                "required": ["path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "Read a text file of the workspace and return its content.",
            "parameters": {
                "type": "object",
                "properties": {"path": {"type": "string", "description": "File path"}},
                "required": ["path"],
            },
        },
    },
]


def in_workspace(path):
    """The tools work inside the workspace folder, so every path starts there."""
    return os.path.join(config.WORKSPACE, path)


def run_tool(name, args):
    if name == "list_files":
        return "\n".join(sorted(os.listdir(in_workspace(args["path"]))))
    if name == "read_file":
        with open(in_workspace(args["path"])) as f:
            return f.read()[:5000]
    raise ValueError(f"Unknown tool: {name}")


def assistant_message(message):
    """Turn the model's answer into a plain message we can store and send back."""
    out = {"role": "assistant", "content": message.content or ""}
    if message.tool_calls:
        out["tool_calls"] = [
            {
                "id": c.id,
                "type": "function",
                "function": {"name": c.function.name, "arguments": c.function.arguments},
            }
            for c in message.tool_calls
        ]
    return out


def run_agent(goal):
    messages = [{"role": "user", "content": goal}]
    for step in range(1, MAX_STEPS + 1):
        reply = llm.client.chat.completions.create(
            model=config.MODEL, max_tokens=1000, extra_body=config.NO_THINKING,
            tools=TOOLS, messages=messages,
        )
        message = reply.choices[0].message
        messages.append(assistant_message(message))

        if not message.tool_calls:
            return message.content or ""

        for call in message.tool_calls:
            name = call.function.name
            print(f"step {step}: {name}({call.function.arguments})")
            try:
                output = run_tool(name, json.loads(call.function.arguments or "{}"))
            except Exception as e:
                output = f"Error: {e}"
            messages.append({"role": "tool", "tool_call_id": call.id, "content": output})
    return "Stopped: too many steps."
