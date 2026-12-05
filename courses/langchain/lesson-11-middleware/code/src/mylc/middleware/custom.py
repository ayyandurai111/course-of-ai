# middleware/custom.py: your own middleware. Middleware is code that runs AROUND the steps of the agent loop.
# Two kinds of hook:
#   node hooks (before_model, after_model ...) run at one point and may update the state;
#   wrap hooks (wrap_model_call, wrap_tool_call) surround one call and decide whether and how to run it.
import time
from datetime import date
from typing import Any

from langchain.agents import AgentState
from langchain.agents.middleware import AgentMiddleware, before_model, dynamic_prompt, after_model, wrap_tool_call
from langgraph.runtime import Runtime


def describe_reply(message) -> str:
    """A short, readable description of what the model just said."""
    calls = getattr(message, "tool_calls", None) or []
    if calls:
        return "asks for " + ", ".join(call["name"] for call in calls)
    return "final answer"


@before_model
def log_before_model(state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
    """Runs before every model call. Return None to change nothing, or a dict to update the state."""
    print(f"[model] calling the model with {len(state['messages'])} messages")
    return None


@after_model
def log_after_model(state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
    """Runs after every model call. The new reply is the last message of the state."""
    print(f"[model] replied: {describe_reply(state['messages'][-1])}")
    return None


@wrap_tool_call
def time_tool_calls(request, handler):
    """A wrap hook: it surrounds ONE tool call. handler(request) runs the real tool (or the next middleware).
    request.tool_call is the model's request: a dict with 'name', 'args' and 'id'."""
    name = request.tool_call["name"]
    started = time.perf_counter()
    try:
        return handler(request)
    finally:
        print(f"[tool]  {name} took {time.perf_counter() - started:.2f}s")


def make_dated_prompt(base_prompt: str):
    """@dynamic_prompt builds the system prompt again before EVERY model call, so it can use fresh facts.
    The function must return the whole prompt as a string."""

    @dynamic_prompt
    def dated_prompt(request) -> str:
        return f"{base_prompt}\nToday's date is {date.today().isoformat()}."

    return dated_prompt


class Tracer(AgentMiddleware):
    """The same idea as a CLASS. Use a class when one middleware needs several hooks or needs to remember settings.
    Each instance needs its own name, because the agent refuses two middleware with the same name."""

    def __init__(self, label: str):
        super().__init__()
        self.label = label

    @property
    def name(self) -> str:
        return f"Tracer-{self.label}"

    def before_model(self, state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
        print(f"    before_model  {self.label}")
        return None

    def after_model(self, state: AgentState, runtime: Runtime) -> dict[str, Any] | None:
        print(f"    after_model   {self.label}")
        return None
