# test_long_term.py: fast checks of the memory helpers. A tiny fake store stands in for the real one,
# so no network, no model and no key are needed.
from mylc.memory.long_term import load_notes, namespace_for, save_note


class FakeItem:
    def __init__(self, value):
        self.value = value


class FakeStore:
    """Same two methods the helpers use: put and search."""

    def __init__(self):
        self.data = {}

    def put(self, namespace, key, value):
        self.data.setdefault(namespace, {})[key] = value

    def search(self, namespace, limit=10):
        return [FakeItem(v) for v in list(self.data.get(namespace, {}).values())[:limit]]


def test_a_saved_note_can_be_loaded():
    store = FakeStore()
    save_note(store, "asha", "likes green")
    assert load_notes(store, "asha") == ["likes green"]


def test_users_are_kept_apart_by_the_namespace():
    store = FakeStore()
    save_note(store, "asha", "likes green")
    assert load_notes(store, "ben") == []
    assert namespace_for("asha") != namespace_for("ben")


def test_an_empty_note_is_refused():
    try:
        save_note(FakeStore(), "asha", "   ")
    except ValueError:
        return
    raise AssertionError("expected a ValueError")


def test_the_limit_is_respected():
    store = FakeStore()
    for i in range(5):
        save_note(store, "asha", f"note {i}")
    assert len(load_notes(store, "asha", limit=3)) == 3
