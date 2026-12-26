# skill_agent.py  (Lesson 7: the agent only gets the tools it is able to use)
import json

from skillkit import config, llm
from skillkit.capabilities import Capabilities, tools_for
from skillkit.loader import SkillError
from skillkit.meter import Meter

MAX_STEPS = 8

SYSTEM = """You are a helpful assistant with a library of skills. Here are the skills you can use:

{catalog}

How to use them:
- If a skill clearly fits the request, call load_skill FIRST and follow its instructions.
- The instructions may name files (read them with read_resource) and scripts (run them with run_script).
- If no skill fits, just answer.
- Paths for script arguments are relative to the project folder, for example samples/expenses.csv."""


def _tool(name, description, properties, required):
    return {"type": "function", "function": {"name": name, "description": description,
            "parameters": {"type": "object", "properties": properties, "required": required}}}


TOOLS = [
    _tool("load_skill", "Load the full instructions of one skill by name.", {"name": {"type": "string"}}, ["name"]),
    _tool("read_resource", "Read a text file inside a skill, such as references/policy.md.",
          {"name": {"type": "string"}, "path": {"type": "string"}}, ["name", "path"]),
    _tool("run_script", "Run a Python script from a skill's scripts/ folder and return what it prints.",
          {"name": {"type": "string"}, "script": {"type": "string"}, "args": {"type": "array", "items": {"type": "string"}}},
          ["name", "script"]),
]


def assistant_message(message):
    out = {"role": "assistant", "content": message.content or ""}
    if message.tool_calls:
        out["tool_calls"] = [
            {"id": c.id, "type": "function", "function": {"name": c.function.name, "arguments": c.function.arguments}}
            for c in message.tool_calls
        ]
    return out


def run_agent(goal, library, model=None, client=None, meter=None, trace=None, verbose=True, capabilities=None):
    """`trace` (a list) gets one entry for each skill action, so you can see which levels were used."""
    client = client or llm.client
    meter = meter or Meter()
    tools = tools_for(TOOLS, capabilities or Capabilities())  # leave out what this agent cannot do
    messages = [{"role": "system", "content": SYSTEM.format(catalog=library.catalog())}, {"role": "user", "content": goal}]
    for step in range(1, MAX_STEPS + 1):
        reply = client.chat.completions.create(
            model=model or config.MODEL, max_tokens=1200, temperature=0, tools=tools, messages=messages,
        )
        meter.add_usage(reply)
        message = reply.choices[0].message
        messages.append(assistant_message(message))
        if not message.tool_calls:
            return message.content or ""
        for call in message.tool_calls:
            name = call.function.name
            try:
                args = json.loads(call.function.arguments or "{}")
                if name == "load_skill":
                    result = library.activate(args["name"])
                elif name == "read_resource":
                    result = library.read_resource(args["name"], args["path"])
                elif name == "run_script":
                    result = library.run_script(args["name"], args["script"], args.get("args", []))
                else:
                    raise SkillError(f"Unknown tool {name}.")
            except (SkillError, KeyError, TypeError, json.JSONDecodeError) as e:
                result = f"Error: {e}"
                args = locals().get("args", {})
            meter.tool_calls += 1
            if trace is not None:
                trace.append({"tool": name, "args": args if isinstance(args, dict) else {}, "ok": not result.startswith("Error:")})
            if verbose:
                print(f"step {step}: {name}({json.dumps(args)[:80]}) -> {len(result)} characters")
            messages.append({"role": "tool", "tool_call_id": call.id, "content": result})
    return "Stopped: too many steps."
