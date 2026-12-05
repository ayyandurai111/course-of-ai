# middleware/resilience.py: keep the agent working when a model or a tool has a bad moment.
from langchain.agents.middleware import ModelFallbackMiddleware, ModelRetryMiddleware, ToolErrorMiddleware, ToolRetryMiddleware, wrap_model_call


def explain_tool_error(error, request):
    """Called when a tool raised an error. Return text for the model (the model reads it and can act on it).
    Return None to let the error go up and stop the run. Name the error type, and do not leak raw details."""
    return f"The tool '{request.tool_call['name']}' failed with {type(error).__name__}. Try again, or tell the user."


def tool_resilience(max_retries=3, delay=0.2):
    """Order matters. Retry sits INNER (later in the list), and on_failure='error' lets the error reach the
    error middleware after the retries are used up. Without it, the error would never be turned into a message."""
    return [
        ToolErrorMiddleware(explain_tool_error),
        ToolRetryMiddleware(max_retries=max_retries, initial_delay=delay, backoff_factor=1.0, jitter=False, on_failure="error"),
    ]


def model_resilience(fallback_model, max_retries=1, delay=0.2):
    """Fallback is OUTER: it only tries the next model after the retries on the first model are used up."""
    return [
        ModelFallbackMiddleware(fallback_model),
        ModelRetryMiddleware(max_retries=max_retries, initial_delay=delay, backoff_factor=1.0, jitter=False, on_failure="error"),
    ]


class OutageCounter:
    """Counts calls and says when to fail: the first `failures` calls fail."""

    def __init__(self, failures: int):
        self.failures = failures
        self.calls = 0

    def should_fail(self) -> bool:
        self.calls += 1
        return self.calls <= self.failures


def simulate_outage(failures: int):
    """A middleware that makes the first `failures` model calls fail, like an outage. Put it INSIDE the retry."""
    counter = OutageCounter(failures)

    @wrap_model_call
    def outage(request, handler):
        if counter.should_fail():
            raise ConnectionError(f"simulated model outage (call {counter.calls})")
        return handler(request)

    return outage, counter
