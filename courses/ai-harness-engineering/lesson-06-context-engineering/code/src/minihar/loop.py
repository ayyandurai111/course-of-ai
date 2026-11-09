# loop.py  (Lesson 6: context engineering)
import asyncio
import json
import os
import sys

from mcp import Client, MCPError, StdioServerParameters

from minihar import config, llm
from minihar.context import TOKEN_LIMIT, clear_old_results

MAX_STEPS = 10
SYSTEM = (
    "You are a careful assistant that works with files in the workspace folder. "
    "Look at the files with your tools before you answer. Keep answers short. "
    "If a tool result was removed, call the tool again if you need it."
)


def server_params():
    """How to start our MCP server. The server is a separate program, so it only gets the
    MINIHAR_* settings (for example MINIHAR_WORKSPACE) and not the rest of our environment."""
    env = {k: v for k, v in os.environ.items() if k.startswith("MINIHAR_")}
    return StdioServerParameters(
        command=sys.executable, args=["-m", "minihar.mcp.server"], cwd=str(config.ROOT), env=env,
    )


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


def parse_args(call):
    """The model sends the tool arguments as JSON text. Return a dict, or None if it is broken."""
    try:
        args = json.loads(call.function.arguments or "{}")
    except json.JSONDecodeError:
        return None
    return args if isinstance(args, dict) else None


def tool_message(call, text):
    """One tool result. It must carry the id of the call it answers."""
    return {"role": "tool", "tool_call_id": call.id, "content": text}


async def run_agent(goal, mcp_client):
    listed = await mcp_client.list_tools()
    tools = [
        {
            "type": "function",
            "function": {"name": t.name, "description": t.description or "", "parameters": t.input_schema},
        }
        for t in listed.tools
    ]
    messages = [{"role": "user", "content": goal}]

    for step in range(1, MAX_STEPS + 1):
        reply = llm.client.chat.completions.create(
            model=config.MODEL, max_tokens=1000, extra_body=config.NO_THINKING,
            tools=tools,
            messages=[{"role": "system", "content": SYSTEM}] + messages,
        )
        used = reply.usage.prompt_tokens
        print(f"step {step}: the model read {used} tokens")
        message = reply.choices[0].message
        messages.append(assistant_message(message))

        if not message.tool_calls:
            return message.content or ""

        for call in message.tool_calls:
            name = call.function.name
            args = parse_args(call)
            if args is None:
                messages.append(tool_message(call, "Error: the arguments were not valid JSON. Send them again."))
                continue
            print(f"step {step}: {name}({args})")
            try:
                result = await mcp_client.call_tool(name, args)
            except MCPError as e:  # the server answered with a protocol error, not a tool result
                messages.append(tool_message(call, f"Error: {e.message}"))
                continue
            text = "\n".join(c.text for c in result.content if c.type == "text")
            if result.is_error:
                text = "Error: " + text
            messages.append(tool_message(call, text or "(no output)"))

        if used > TOKEN_LIMIT:
            clear_old_results(messages)
    return "Stopped: too many steps."


async def main(goal):
    async with Client(server_params()) as mcp_client:
        print(await run_agent(goal, mcp_client))
