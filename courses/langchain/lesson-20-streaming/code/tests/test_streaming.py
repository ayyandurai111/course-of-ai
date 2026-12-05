# test_streaming.py: fast checks of the helpers. No network, no model and no key are needed.
from mylc.streaming import format_chunk, text_of
from mylc.tools.progress import count_words


def test_text_of_handles_strings_and_blocks():
    assert text_of("hello") == "hello"
    assert text_of([{"type": "text", "text": "he"}, {"type": "text", "text": "llo"}]) == "hello"
    assert text_of(None) == ""


def test_updates_and_custom_chunks_become_one_line():
    assert format_chunk("custom", "scanned a.py") == "[progress] scanned a.py"
    assert format_chunk("updates", {"model": {}, "tools": {}}) == "[step] model, tools"
    assert format_chunk("messages", ("x", {})) is None


def test_count_words():
    assert count_words("one two  three\nfour") == 4
    assert count_words("") == 0
