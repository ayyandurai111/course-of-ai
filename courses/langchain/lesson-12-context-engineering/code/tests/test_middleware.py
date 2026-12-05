# test_middleware.py: fast checks of the pure parts of our middleware. No network, no model and no key are needed.
from types import SimpleNamespace

from mylc.middleware.custom import describe_reply


def test_a_reply_with_tool_calls_is_described_by_the_tools_it_asks_for():
    message = SimpleNamespace(tool_calls=[{"name": "list_files"}, {"name": "read_file"}])
    assert describe_reply(message) == "asks for list_files, read_file"


def test_a_reply_without_tool_calls_is_a_final_answer():
    assert describe_reply(SimpleNamespace(tool_calls=[])) == "final answer"
    assert describe_reply(SimpleNamespace()) == "final answer"
