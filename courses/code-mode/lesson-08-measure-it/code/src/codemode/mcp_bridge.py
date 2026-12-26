# mcp_bridge.py  (Lesson 5: turn the tools of ANY MCP server into Code Mode functions)
import asyncio
import json
import os
import sys

from mcp import Client, StdioServerParameters

from codemode import config
from codemode.registry import Registry, Tool


def server_params():
    """How to start our MCP server. It gets only the CODEMODE_* settings, not the rest of your environment."""
    env = {k: v for k, v in os.environ.items() if k.startswith("CODEMODE_")}
    return StdioServerParameters(
        command=sys.executable, args=["-m", "codemode.mcp_server"], cwd=str(config.ROOT), env=env,
    )


def _make_function(client, loop, name, param_names):
    """A plain function the sandbox can call. The MCP client lives in the main loop, so we ask it from here."""
    def fn(*args, **kwargs):
        kwargs.update(zip(param_names, args))  # allow positional arguments
        future = asyncio.run_coroutine_threadsafe(client.call_tool(name, kwargs), loop)
        result = future.result(timeout=30)
        text = "\n".join(c.text for c in result.content if c.type == "text")
        if result.is_error:
            raise ValueError(text)
        return json.loads(text)
    return fn


async def registry_from_mcp(client, loop):
    """List the server's tools and wrap each one. The model never needs to know MCP exists."""
    listed = await client.list_tools()
    registry = Registry()
    for t in listed.tools:
        schema = t.input_schema or {}
        props = schema.get("properties", {})
        params = {k: {kk: vv for kk, vv in v.items() if kk in ("type", "default")} for k, v in props.items()}
        description = " ".join((t.description or "").split())
        fn = _make_function(client, loop, t.name, list(params))
        registry.add(Tool(t.name, description, params, schema.get("required", []), fn, returns="dict | list"))
    return registry
