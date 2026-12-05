"""run_with_middleware.py: the agent from the Your First Agent lesson, with your own middleware around it.
Try: python scripts/run_with_middleware.py "Which Python files are in the workspace folder?"
Flag --order shows the order in which two middleware run."""
import argparse

from mylc import config
from mylc.agent import SYSTEM_PROMPT, build_agent
from mylc.middleware.custom import Tracer, log_after_model, log_before_model, make_dated_prompt, time_tool_calls

parser = argparse.ArgumentParser()
parser.add_argument("question", nargs="*")
parser.add_argument("--order", action="store_true", help="show the order of two middleware")
args = parser.parse_args()
question = " ".join(args.question) or "Which Python files are in the workspace folder?"

if args.order:
    middleware = [Tracer("A"), Tracer("B")]  # A is first in the list
else:
    middleware = [log_before_model, log_after_model, time_tool_calls, make_dated_prompt(SYSTEM_PROMPT)]

agent = build_agent(middleware=middleware)
result = agent.invoke({"messages": [{"role": "user", "content": question}]}, config={"recursion_limit": config.RECURSION_LIMIT})
print("\nAnswer:", result["messages"][-1].content)
