# test_notes.py: fast checks of the notebook logic. No MCP, no network, no model and no key are needed.
from mylc.mcp.notes import NoteBook


def test_a_saved_note_can_be_read_and_listed():
    book = NoteBook()
    assert book.add("todo", "buy tent pegs").startswith("Saved")
    assert book.read("todo") == "buy tent pegs"
    assert book.titles() == "- todo"


def test_saving_the_same_title_replaces_the_note():
    book = NoteBook()
    book.add("todo", "one")
    book.add("todo", "two")
    assert book.read("todo") == "two"


def test_a_missing_note_gives_a_helpful_message():
    book = NoteBook()
    book.add("a", "x")
    assert "No note called 'b'" in book.read("b") and "a" in book.read("b")
    assert NoteBook().titles() == "No notes yet."


def test_bad_input_is_answered_in_text_not_with_an_error():
    book = NoteBook()
    assert "needed" in book.add("", "text")
    assert "too long" in book.add("x" * 100, "text")
    assert "too long" in book.add("t", "x" * 3000)
