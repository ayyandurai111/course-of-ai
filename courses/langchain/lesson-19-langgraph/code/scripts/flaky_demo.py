"""flaky_demo.py: a tool that fails twice, handled three ways. Run: python scripts/flaky_demo.py"""
from mylc import config
from mylc.agent import build_agent
from mylc.middleware.resilience import explain_tool_error, tool_resilience
from mylc.tools import flaky
from langchain.agents.middleware import ToolErrorMiddleware

QUESTION = "What is the status of order A-1001?"
limits = {"recursion_limit": config.RECURSION_LIMIT}


def run(label, middleware):
    counter = flaky.reset(failures=2)
    agent = build_agent(tools=[flaky.order_status], middleware=middleware)
    print(f"\n== {label} ==")
    try:
        result = agent.invoke({"messages": [{"role": "user", "content": QUESTION}]}, limits)
        print("Agent:", result["messages"][-1].content)
    except Exception as error:
        print(f"The run crashed: {type(error).__name__}: {error}")
    print(f"(the tool was called {counter.calls} times)")


run("1. nothing: the first failure ends the run", [])
run("2. error middleware only: the model reads the error and may try again", [ToolErrorMiddleware(explain_tool_error)])
run("3. retry + error middleware: the program retries before the model even knows", tool_resilience(max_retries=3))
