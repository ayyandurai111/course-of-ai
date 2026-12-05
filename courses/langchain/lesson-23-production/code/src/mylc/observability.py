# observability.py: tracing with LangSmith. A TRACE records every step of a run: model calls, tool calls,
# inputs, outputs, timing and token counts. Tracing is switched on with environment variables.
import os

from mylc import config  # noqa: F401  (importing config loads the .env file into the environment)


def tracing_status(env=None) -> dict:
    """What the environment says about tracing. The key itself is never returned."""
    env = os.environ if env is None else env
    enabled = str(env.get("LANGSMITH_TRACING", "")).strip().lower() in {"true", "1", "yes"}
    has_key = bool(env.get("LANGSMITH_API_KEY"))
    return {
        "enabled": enabled,
        "has_key": has_key,
        "project": env.get("LANGSMITH_PROJECT") or "default",
        "ready": enabled and has_key,
    }


def describe_status(status: dict) -> str:
    if status["ready"]:
        return f"Tracing is ON. Runs are sent to LangSmith, project '{status['project']}'."
    if status["enabled"] and not status["has_key"]:
        return "LANGSMITH_TRACING is on, but LANGSMITH_API_KEY is missing."
    return "Tracing is OFF (nothing leaves your computer)."


def traced(tags=None, metadata=None):
    """Trace the runs inside a `with` block, even if LANGSMITH_TRACING is not set. tags and metadata make the traces
    easy to find. Careful: a trace contains prompts, tool arguments and results, so do not send private data."""
    import langsmith

    return langsmith.tracing_context(enabled=True, tags=tags or [], metadata=metadata or {})
