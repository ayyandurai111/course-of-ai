# middleware/guardrails.py: limits and filters that wrap the agent. Each one is a ready-made LangChain middleware.
from langchain.agents.middleware import ModelCallLimitMiddleware, PIIMiddleware, ToolCallLimitMiddleware

from mylc import config


def guardrail_middleware(max_model_calls=None, max_tool_calls=None) -> list:
    return [
        # PII = personal data. 'redact' replaces a match with [REDACTED_EMAIL]; it also cleans tool results,
        # because a tool (or a document) can carry personal data into the conversation.
        PIIMiddleware("email", strategy="redact", apply_to_input=True, apply_to_tool_results=True),
        # 'mask' keeps the last digits, like ****-****-****-1111.
        PIIMiddleware("credit_card", strategy="mask", apply_to_input=True),
        # A custom type: a regex for our own secret. 'block' stops the run with an error instead of hiding it.
        PIIMiddleware("nvidia_key", detector=r"nvapi-[A-Za-z0-9_-]{20,}", strategy="block", apply_to_input=True, apply_to_output=True),
        # Budgets: they stop a run that loops or costs too much. 'end' stops politely.
        ModelCallLimitMiddleware(run_limit=max_model_calls or config.MAX_MODEL_CALLS, exit_behavior="end"),
        ToolCallLimitMiddleware(run_limit=max_tool_calls or config.MAX_TOOL_CALLS),
    ]
