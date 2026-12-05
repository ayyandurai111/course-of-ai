"""deep_demo.py: give a deep agent a bigger job and watch it plan, delegate and write a file.
Run: python scripts/deep_demo.py"""
import sys

from mylc import config
from mylc.deep.deep_agent import build_deep_agent
from mylc.middleware.custom import describe_reply
from mylc.rag.vectorstore import load_chunks, load_store

task = " ".join(sys.argv[1:]) or (
    "Write a short report that compares the return rules for tents, footwear and gift cards, "
    "and lists the shipping options with their prices."
)
agent = build_deep_agent(load_store(), load_chunks())

seen, last = 0, None
for state in agent.stream(
    {"messages": [{"role": "user", "content": task}]},
    config={"recursion_limit": config.DEEP_RECURSION_LIMIT},
    stream_mode="values",  # the whole state after every step
):
    messages = state["messages"]
    for message in messages[seen:]:
        if getattr(message, "type", "") == "tool":
            print(f"  tool result  {getattr(message, 'name', '?')}: {len(str(message.content))} characters")
        elif getattr(message, "type", "") == "ai":
            print(f"  model        {describe_reply(message)}")
    seen, last = len(messages), state

print("\nFinal answer:", last["messages"][-1].content)
print("Files the agent wrote:", list((last.get("files") or {}).keys()) or "none")
print("To-do list items:", len(last.get("todos") or []))
