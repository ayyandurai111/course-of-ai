# middleware/context.py: keep the context window under control. Two ready-made middleware from LangChain.
from langchain.agents.middleware import ClearToolUsesEdit, ContextEditingMiddleware, SummarizationMiddleware

from mylc import config


def summarize_history(messages) -> str:
    """One line about a message list, for printing: how many messages and how the list starts."""
    first = " ".join(str(getattr(messages[0], "content", "")).split())[:60] if messages else ""
    cleared = sum(1 for m in messages if getattr(m, "content", None) == "[cleared]")
    return f"{len(messages)} messages, {cleared} tool results cleared, starts with: {first!r}"


def context_middleware(summary_model):
    """Order matters: first clear old tool results (cheap), then summarize what is still too long.
    summary_model: the model that writes the summary. A small, cheap model is fine for this."""
    return [
        ContextEditingMiddleware(
            edits=[
                ClearToolUsesEdit(
                    trigger=config.CLEAR_TOOLS_TRIGGER_TOKENS,  # token count that starts the clearing
                    keep=config.CLEAR_TOOLS_KEEP,  # the newest tool results are never cleared
                    placeholder="[cleared]",  # what replaces an old tool result
                ),
            ],
        ),
        SummarizationMiddleware(
            model=summary_model,
            trigger=("messages", config.SUMMARY_TRIGGER_MESSAGES),
            keep=("messages", config.SUMMARY_KEEP_MESSAGES),
        ),
    ]
