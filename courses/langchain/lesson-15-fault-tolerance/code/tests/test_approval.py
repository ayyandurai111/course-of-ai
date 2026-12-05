# test_approval.py: fast checks of the approval helpers and of the write/delete tools. They use a temporary
# workspace and stand-in objects, so no network, no model and no key are needed.
import tempfile
from pathlib import Path
from types import SimpleNamespace

from mylc import config
from mylc.middleware.approval import approve, describe_action, edit, pending_actions, reject, run_with_decisions
from mylc.tools import files


def make_workspace(**contents):
    folder = Path(tempfile.mkdtemp())
    for name, text in contents.items():
        (folder / name).write_text(text, encoding="utf-8")
    config.WORKSPACE = folder
    return folder


def test_the_decision_shapes_are_what_langchain_expects():
    assert approve() == {"type": "approve"}
    assert reject("no")["type"] == "reject" and reject("no")["message"] == "no"
    assert edit("delete_file", {"path": "b.txt"}) == {"type": "edit", "edited_action": {"name": "delete_file", "args": {"path": "b.txt"}}}


def test_an_action_is_described_with_its_arguments():
    assert describe_action({"name": "delete_file", "args": {"path": "a.txt"}}) == "delete_file(path='a.txt')"


def test_pending_actions_are_read_from_the_interrupts_of_the_state():
    action = {"name": "delete_file", "args": {"path": "a.txt"}}
    snapshot = SimpleNamespace(interrupts=[SimpleNamespace(value={"action_requests": [action]})])
    assert pending_actions(snapshot) == [action]
    assert pending_actions(SimpleNamespace(interrupts=[])) == []


class FakeAgent:
    """Pauses once with one action, then finishes after it gets the decision."""

    def __init__(self):
        self.resumed_with = None
        self.paused = True

    def invoke(self, payload, config):
        if not isinstance(payload, dict) or "messages" not in payload:  # a Command
            self.resumed_with = payload.resume
            self.paused = False
        return {"messages": []}

    def get_state(self, config):
        actions = [{"name": "delete_file", "args": {"path": "a.txt"}}] if self.paused else []
        return SimpleNamespace(interrupts=[SimpleNamespace(value={"action_requests": actions})] if actions else [])


def test_run_with_decisions_resumes_with_one_decision_per_action():
    agent = FakeAgent()
    _result, history = run_with_decisions(agent, "delete it", {}, lambda action: reject("no"))
    assert agent.resumed_with == {"decisions": [reject("no")]}
    assert len(history) == 1


def test_write_and_delete_stay_inside_the_workspace():
    folder = make_workspace()
    files.write_file("sub/new.txt", "hello")
    assert (folder / "sub" / "new.txt").read_text() == "hello"
    assert files.delete_file("sub/new.txt").startswith("Deleted")
    for bad in (lambda: files.write_file("../escape.txt", "x"), lambda: files.delete_file("/etc/hostname")):
        try:
            bad()
        except ValueError as error:
            assert "outside the workspace folder" in str(error)
        else:
            raise AssertionError("expected the fence to refuse this path")


def test_deleting_a_missing_file_gives_a_clear_error():
    make_workspace()
    try:
        files.delete_file("nothing.txt")
    except ValueError as error:
        assert "No file at 'nothing.txt'" in str(error)
    else:
        raise AssertionError("expected a ValueError")
