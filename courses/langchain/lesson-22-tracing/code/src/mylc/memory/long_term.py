# memory/long_term.py: long-term memory = facts that survive across threads, kept in a STORE.
# A store holds JSON documents under a namespace (like a folder) and a key (like a file name).
# The helpers below only call store.put / store.search, so they work with any store.
import re
import uuid
from dataclasses import dataclass


@dataclass
class Context:
    """Run-time facts about WHO is calling. It is passed with invoke(..., context=Context(user_id=...))
    and is NOT saved in the conversation."""

    user_id: str


def make_store():
    """InMemoryStore keeps the data in this program's memory. For real use, use a database-backed store."""
    from langgraph.store.memory import InMemoryStore

    return InMemoryStore()


def namespace_for(user_id: str) -> tuple:
    """The user id is part of the namespace, so one user can never read another user's memories."""
    return ("memories", user_id)


SECRET_PATTERNS = [
    r"nvapi-[A-Za-z0-9_-]{10,}",  # an NVIDIA key
    r"\bsk-[A-Za-z0-9]{16,}",  # a typical API key
    r"(?i)\b(password|passwd|secret|api[_ -]?key|token)\b\s*(is|=|:)",  # "my password is ..."
    r"\b(?:\d[ -]?){13,16}\b",  # something that looks like a card number
]


def looks_like_secret(text: str) -> bool:
    """A cheap check for text that should never be saved in memory."""
    return any(re.search(pattern, text) for pattern in SECRET_PATTERNS)


def save_note(store, user_id: str, text: str) -> str:
    """Save one short fact. Returns the key it was saved under."""
    text = text.strip()
    if not text:
        raise ValueError("Nothing to save: the note is empty.")
    if looks_like_secret(text):
        raise ValueError("That looks like a secret (a password, a key or a card number), so it was not saved.")
    key = uuid.uuid4().hex[:8]
    store.put(namespace_for(user_id), key, {"text": text})
    return key


def load_notes(store, user_id: str, limit: int = 20) -> list:
    """All notes of one user (no query and no filter: search just lists the namespace)."""
    items = store.search(namespace_for(user_id), limit=limit)
    return [item.value["text"] for item in items]
