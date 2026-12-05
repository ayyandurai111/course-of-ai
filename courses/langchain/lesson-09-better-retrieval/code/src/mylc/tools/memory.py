# tools/memory.py: two tools that let the agent write and read its own long-term memory.
# The parameter `runtime: ToolRuntime[Context]` is filled in by LangChain. The model never sees it.
from langchain.tools import ToolRuntime, tool

from mylc.memory.long_term import Context, load_notes, save_note


@tool
def remember(fact: str, runtime: ToolRuntime[Context]) -> str:
    """Save one short fact about the user for future conversations, for example a preference or a name.
    Save only things the user clearly asked you to remember or that will help later."""
    try:
        save_note(runtime.store, runtime.context.user_id, fact)
    except ValueError as error:
        return str(error)
    return "Saved."


@tool
def recall(runtime: ToolRuntime[Context]) -> str:
    """List everything saved about the current user. Use this at the start of a conversation,
    or when the user asks what you know about them."""
    notes = load_notes(runtime.store, runtime.context.user_id)
    return "\n".join(f"- {n}" for n in notes) or "Nothing saved yet."


MEMORY_TOOLS = [remember, recall]
