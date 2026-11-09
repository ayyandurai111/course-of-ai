# loop.py  (Lesson 17: production)
import asyncio
import json
import os
import sys

from mcp import Client, MCPError, StdioServerParameters

from minihar import config, hooks, memory, prompts, streaming, verify
from minihar.checkpoint import clear_checkpoint, load_checkpoint, save_checkpoint
from minihar.context import TOKEN_LIMIT, clear_old_results
from minihar.observability.trace import log_event
from minihar.orchestration.helpers import ASK_HELPER, HELPER_MAX_STEPS, HELPER_SYSTEM, HELPER_TOOLS
from minihar.safety.gate import DENIED_MESSAGE, ask_person, is_read_only
from minihar.safety.untrusted import INSTRUCTION_TOOLS, wrap_untrusted

MAX_STEPS = 10
TOKEN_BUDGET = 60000  # stop a run when it has read this many input tokens
MAX_FIXES = 2  # how many times we send an answer back. A limit, or the agent could argue forever.
TOKENS = {"read": 0}  # count every token any agent reads


def server_params():
    """How to start our MCP server. The server is a separate program, so it only gets the
    MINIHAR_* settings (for example MINIHAR_WORKSPACE) and not the rest of our environment."""
    env = {k: v for k, v in os.environ.items() if k.startswith("MINIHAR_")}
    return StdioServerParameters(
        command=sys.executable, args=["-m", "minihar.mcp.server"], cwd=str(config.ROOT), env=env,
    )


def to_api_tool(t):
    return {
        "type": "function",
        "function": {"name": t.name, "description": t.description or "", "parameters": t.input_schema},
    }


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


def finish(label, stats, answer):
    """Every way out of the loop passes through here, so the stop hooks always run (for the lead agent)."""
    if label == "lead":
        hooks.run_stop(stats)
    return answer


async def run_loop(goal, mcp_client, system, tools, max_steps, label, read_only, run_id=None):
    messages, first_step = load_checkpoint(run_id, goal)
    spent = 0
    stats = {"steps": 0, "tool_calls": 0, "blocked": 0, "fixes": 0}

    for step in range(first_step, max_steps + 1):
        reply = streaming.ask_model(system, messages, tools, label)
        stats["steps"] += 1
        used = reply.usage.prompt_tokens
        spent += used
        TOKENS["read"] += used
        print(f"[{label}] step {step}: the model read {used} tokens")
        log_event("model", label=label, step=step, input_tokens=used)
        message = reply.choices[0].message
        messages.append(assistant_message(message))

        if not message.tool_calls:
            # Check the work before handing it over. Only the lead agent's answer is checked.
            problems = verify.check(message.content or "", messages) if label == "lead" else []
            if problems and stats["fixes"] < MAX_FIXES:
                stats["fixes"] += 1
                log_event("verify", label=label, problems=problems)
                print(f"[{label}] check failed: {problems}")
                messages.append({"role": "user", "content": verify.feedback(problems)})
                continue
            clear_checkpoint(run_id)
            return finish(label, stats, message.content or "")

        for call in message.tool_calls:
            name = call.function.name
            args = parse_args(call)
            if args is None:
                messages.append(tool_message(call, "Error: the arguments were not valid JSON. Send them again."))
                continue

            # Hooks come first: they run every time, and the model cannot talk its way past them.
            args, blocked = hooks.run_before(name, args)
            stats["tool_calls"] += 1

            # The gate: reads and helpers pass, everything else asks a person.
            if blocked:
                decision = "blocked by a hook"
                stats["blocked"] += 1
            elif name == "ask_helper" or name in read_only:
                decision = "allowed"
            elif ask_person(name, args):
                decision = "allowed by person"
            else:
                decision = "denied"
            log_event("tool", label=label, name=name, input=args, decision=decision)
            print(f"[{label}] {name}: {decision}")

            if decision == "blocked by a hook":
                text = f"Blocked by a rule: {blocked}. Do not try again. Tell the person what you wanted to do."
                is_error = True
            elif decision == "denied":
                text, is_error = DENIED_MESSAGE, True
            else:
                if name == "ask_helper":
                    text = await run_helper(args["task"], mcp_client)
                    is_error = False
                else:
                    try:
                        result = await mcp_client.call_tool(name, args)
                        text = "\n".join(c.text for c in result.content if c.type == "text")
                        is_error = bool(result.is_error)
                    except MCPError as e:  # a protocol error, not a tool result
                        text, is_error = e.message, True
                if is_error:
                    text = "Error: " + text
                text = hooks.run_after(name, text)
                if name not in INSTRUCTION_TOOLS or is_error:
                    text = wrap_untrusted(name, text or "(no output)")
            log_event("result", label=label, name=name, chars=len(text), error=is_error)
            messages.append(tool_message(call, text))

        if used > TOKEN_LIMIT:
            clear_old_results(messages)
        save_checkpoint(run_id, messages, step + 1)
        if spent > TOKEN_BUDGET:
            return finish(label, stats, "Stopped: this run used up its token budget.")
    return finish(label, stats, "Stopped: too many steps.")


async def run_helper(task, mcp_client):
    listed = await mcp_client.list_tools()
    tools = [to_api_tool(t) for t in listed.tools if t.name in HELPER_TOOLS]
    return await run_loop(task, mcp_client, HELPER_SYSTEM, tools,
                          HELPER_MAX_STEPS, "helper", HELPER_TOOLS)


async def run_agent(goal, mcp_client, run_id=None):
    listed = await mcp_client.list_tools()
    read_only = {t.name for t in listed.tools if is_read_only(t)}
    tools = [to_api_tool(t) for t in listed.tools] + [ASK_HELPER]
    return await run_loop(goal, mcp_client, prompts.SYSTEM + prompts.skills_block() + memory.notes_block(), tools,
                          MAX_STEPS, "lead", read_only, run_id)


async def run_once(goal, run_id=None):
    async with Client(server_params()) as mcp_client:
        return await run_agent(goal, mcp_client, run_id)


async def main(goal):
    answer = await run_once(goal, os.environ.get("MINIHAR_RUN_ID"))
    if answer != streaming.LAST_STREAMED["text"]:  # a streamed answer is already on the screen
        print(answer)
    print(f"Tokens read by all agents: {TOKENS['read']}")
