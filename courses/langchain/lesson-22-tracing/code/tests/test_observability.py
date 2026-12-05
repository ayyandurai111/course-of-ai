# test_observability.py: fast checks of the tracing status. A dictionary stands in for the environment,
# so no network, no model and no key are needed.
import json

from mylc import config
from mylc.observability import describe_status, tracing_status


def test_tracing_is_off_by_default():
    status = tracing_status({})
    assert status == {"enabled": False, "has_key": False, "project": "default", "ready": False}
    assert "OFF" in describe_status(status)


def test_tracing_is_ready_only_with_the_switch_and_a_key():
    status = tracing_status({"LANGSMITH_TRACING": "true", "LANGSMITH_API_KEY": "lsv2_x", "LANGSMITH_PROJECT": "demo"})
    assert status["ready"] and status["project"] == "demo"
    assert not tracing_status({"LANGSMITH_TRACING": "true"})["ready"]
    assert not tracing_status({"LANGSMITH_API_KEY": "lsv2_x"})["ready"]


def test_the_key_is_never_part_of_the_status():
    status = tracing_status({"LANGSMITH_TRACING": "true", "LANGSMITH_API_KEY": "lsv2_SECRET"})
    assert "SECRET" not in json.dumps(status) and "SECRET" not in describe_status(status)


def test_the_studio_config_points_at_files_that_exist():
    spec = json.loads((config.ROOT / "langgraph.json").read_text(encoding="utf-8"))
    for target in spec["graphs"].values():
        path, variable = target.split(":")
        assert (config.ROOT / path).is_file() and variable == "agent"
