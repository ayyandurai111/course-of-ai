# loop.py  (Lesson 4: better tools)
import json

from minihar import config, llm
from minihar.tools import files

MAX_STEPS = 10

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "list_files",
            "description": (
                "List the files and folders inside one folder of the workspace. Use this first to see "
                "what exists. Pass '.' for the workspace folder. Folders end with '/'. "
                "Does not look inside subfolders."
            ),
            "parameters": {
                "type": "object",
                "properties": {"path": {"type": "string", "description": "Folder path, for example '.'"}},
                "required": ["path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": (
                "Read one text file and return its content. Use list_files first if "
                "you are not sure of the path. Long files are cut off, and the end of "
                "the result says how much was cut."
            ),
            "parameters": {
                "type": "object",
                "properties": {"path": {"type": "string", "description": "File path, for example 'notes.md'"}},
                "required": ["path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_text",
            "description": (
                "Find lines that contain some exact text, in .py, .md and .txt files, "
                "including subfolders. Returns up to 20 matches as 'file:line: text'. "
                "Use this to find where something is before you read a whole file. "
                "This is plain text matching, not a regular expression."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "text": {"type": "string", "description": "Exact text to look for"},
                    "path": {"type": "string", "description": "Folder to search. Default '.'"},
                },
                "required": ["text"],
            },
        },
    },
]


def run_tool(name, args):
    if name == "list_files":
        return files.list_files(args["path"])
    if name == "read_file":
        return files.read_file(args["path"])
    if name == "search_text":
        return files.search_text(args["text"], args.get("path", "."))
    raise ValueError(f"Unknown tool '{name}'. Available: list_files, read_file, search_text.")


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
