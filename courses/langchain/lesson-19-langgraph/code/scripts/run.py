"""run.py: give the agent a task and watch every step.
Try: python scripts/run.py "Where in the workspace folder is the function total_value defined, and what does it return?" """
import sys

from langgraph.errors import GraphRecursionError

from mylc import config
from mylc.agent import build_agent

question = " ".join(sys.argv[1:]) or "How many Python files are in the workspace folder, and what is each one for?"
agent = build_agent()

try:
    # stream_mode="updates" gives one chunk per step: {step name: {"messages": [new messages]}}
    for step in agent.stream(
        {"messages": [{"role": "user", "content": question}]},
        config={"recursion_limit": config.RECURSION_LIMIT},  # the brake
        stream_mode="updates",
    ):
        for _name, update in step.items():
            messages = update.get("messages", []) if isinstance(update, dict) else []
            for message in messages:
                message.pretty_print()
except GraphRecursionError:
    print(f"\nStopped: the agent used all {config.RECURSION_LIMIT} steps without finishing.")
