# test_memory.py: fast checks that need no model and no network.
from mylc.memory.short_term import thread_config


def test_thread_config_has_the_shape_langgraph_expects():
    assert thread_config("a") == {"configurable": {"thread_id": "a"}}


def test_different_threads_get_different_configs():
    assert thread_config("a") != thread_config("b")
