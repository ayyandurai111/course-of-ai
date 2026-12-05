"""guardrails_demo.py: try each guardrail. Run: python scripts/guardrails_demo.py
Flag --max-tools N   makes the tool budget very small, so you can see it stop the agent."""
import argparse

from mylc import config
from mylc.agent import build_agent
from mylc.middleware.guardrails import guardrail_middleware

parser = argparse.ArgumentParser()
parser.add_argument("--max-tools", type=int, default=None)
args = parser.parse_args()

agent = build_agent(middleware=guardrail_middleware(max_tool_calls=args.max_tools))
limits = {"recursion_limit": config.RECURSION_LIMIT}


def ask(label, text):
    print(f"\n== {label} ==")
    try:
        result = agent.invoke({"messages": [{"role": "user", "content": text}]}, limits)
        print("Agent:", result["messages"][-1].content)
    except Exception as error:  # the 'block' strategy raises an error on purpose
        print(f"Stopped by a guardrail: {type(error).__name__}: {error}")


ask("1. personal data in the question (the model should only see the redacted version)",
    "My email is ana@example.com and my card is 4111 1111 1111 1111. Repeat my message back to me exactly.")
ask("2. a secret in the question (blocked)", "Here is my key nvapi-ABCDEFGHIJKLMNOPQRSTUVWXYZ123456 please remember it.")
ask("3. a task that needs several tool calls (budget)", "Read every file in the workspace folder, one by one, and name the longest.")
