# test_guardrails.py: fast checks of the secret filter used before saving to memory. A fake store is enough.
from mylc.memory.long_term import load_notes, looks_like_secret, save_note


class FakeItem:
    def __init__(self, value):
        self.value = value


class FakeStore:
    def __init__(self):
        self.data = {}

    def put(self, namespace, key, value):
        self.data.setdefault(namespace, {})[key] = value

    def search(self, namespace, limit=10):
        return [FakeItem(v) for v in list(self.data.get(namespace, {}).values())[:limit]]


def test_secrets_are_recognised():
    assert looks_like_secret("my password is hunter2")
    assert looks_like_secret("key nvapi-ABCDEFGHIJ1234567890")
    assert looks_like_secret("card 4111 1111 1111 1111")


def test_normal_facts_are_not_secrets():
    assert not looks_like_secret("likes short answers and the colour green")
    assert not looks_like_secret("lives in Chennai, born in 1990")


def test_a_secret_is_refused_and_not_saved():
    store = FakeStore()
    try:
        save_note(store, "asha", "my password is hunter2")
    except ValueError as error:
        assert "looks like a secret" in str(error)
    else:
        raise AssertionError("expected a ValueError")
    assert load_notes(store, "asha") == []
