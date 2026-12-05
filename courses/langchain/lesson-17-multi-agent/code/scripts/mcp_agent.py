"""mcp_agent.py: an agent that uses tools from an MCP server. MCP tools are async, so the agent is called with ainvoke.
Try: python scripts/mcp_agent.py "Save a note called todo with the text buy tent pegs, then list my notes." """
import asyncio
import sys

from mylc import config
from mylc.agent import build_agent
from mylc.mcp.client import NOTES_PROMPT, make_adapter


async def main(question: str):
    async with make_adapter() as adapter:  # starts the server, and stops it when the block ends
        tools = await adapter.list_tools()  # ask the server what it offers, as LangChain tools
        print("Tools found on the server:")
        for tool in tools:
            print(f"  - {tool.name}: {' '.join(tool.description.split())[:70]}")
        agent = build_agent(tools=tools, system_prompt=NOTES_PROMPT)
        result = await agent.ainvoke(
            {"messages": [{"role": "user", "content": question}]},
            config={"recursion_limit": config.RECURSION_LIMIT},
        )
        print("\nAgent:", result["messages"][-1].content)


question = " ".join(sys.argv[1:]) or "Save a note called todo with the text buy tent pegs, then list my notes."
asyncio.run(main(question))
