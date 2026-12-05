# test_multi.py: fast checks of the helpers. They use stand-in objects, so no network, no model and no key are needed.
from types import SimpleNamespace

from mylc.multi.router import pick
from mylc.multi.subagents import final_text


def test_final_text_reads_the_last_message_of_a_dict_result():
    result = {"messages": [SimpleNamespace(content="first"), SimpleNamespace(content="the answer")]}
    assert final_text(result) == "the answer"


def test_final_text_also_reads_a_result_object_with_value():
    result = SimpleNamespace(value={"messages": [SimpleNamespace(content="the answer")]})
    assert final_text(result) == "the answer"


def test_final_text_joins_text_blocks():
    blocks = [{"type": "text", "text": "hello"}, {"type": "text", "text": "world"}]
    assert final_text({"messages": [SimpleNamespace(content=blocks)]}) == "hello world"


def test_pick_returns_the_agent_or_none():
    agents = {"files": "F", "docs": "D"}
    assert pick(agents, "docs") == "D"
    assert pick(agents, "none") is None
