"""stream_modes.py: the classic stream modes at the same time, plus progress from inside a tool.
Run: python scripts/stream_modes.py"""
import sys

from mylc import config
from mylc.agent import build_agent
from mylc.streaming import format_chunk, text_of
from mylc.tools import TOOLS
from mylc.tools.progress import scan_workspace

question = " ".join(sys.argv[1:]) or "Use scan_workspace to count the words in the workspace and tell me the total."
agent = build_agent(tools=TOOLS + [scan_workspace])

# With a LIST of modes, every item is a pair: (mode, chunk).
for mode, chunk in agent.stream(
    {"messages": [{"role": "user", "content": question}]},
    config={"recursion_limit": config.RECURSION_LIMIT},
    stream_mode=["updates", "messages", "custom"],
):
    if mode == "messages":  # the chunk is (a piece of the model's text, metadata)
        token, _metadata = chunk
        print(text_of(token.content), end="", flush=True)
    else:
        line = format_chunk(mode, chunk)
        if line:
            print("\n" + line)
print()
