# code_mcp.py: Code Mode on top of an MCP server. The tools live in another program; the model still writes code.
# Try: python scripts/code_mcp.py 1
import asyncio
import sys

from mcp import Client

from codemode import mcp_bridge, tasks
from codemode.code_mode import run_code_mode
from codemode.meter import Meter


async def main(number):
    task = tasks.TASKS[number - 1]
    print("Question:", task["question"], "\n")
    async with Client(mcp_bridge.server_params()) as client:
        reg = await mcp_bridge.registry_from_mcp(client, asyncio.get_running_loop())
        print(f"The MCP server offers {len(reg.tools)} tools: {', '.join(reg.tools)}\n")
        meter = Meter()
        # The model call and the sandbox block, so they run in a worker thread. The MCP client keeps working here.
        answer = await asyncio.to_thread(run_code_mode, task["question"], meter, True, reg)
    print("\nAnswer:", answer)
    print("Correct:", tasks.is_correct(task, answer))
    print(meter.report())


asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 1))
