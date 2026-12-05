# test_context.py: fast checks of the printing helper. No network, no model and no key are needed.
from types import SimpleNamespace

from mylc.middleware.context import summarize_history


def test_it_counts_messages_and_cleared_tool_results():
    messages = [SimpleNamespace(content="hello there"), SimpleNamespace(content="[cleared]"), SimpleNamespace(content="[cleared]")]
    text = summarize_history(messages)
    assert text.startswith("3 messages, 2 tool results cleared")
    assert "hello there" in text


def test_an_empty_history_is_fine():
    assert summarize_history([]).startswith("0 messages")
