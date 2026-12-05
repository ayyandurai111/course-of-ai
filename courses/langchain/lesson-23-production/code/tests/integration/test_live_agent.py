# test_live_agent.py: INTEGRATION tests call the real model, so they are slow, cost a little, and may be flaky.
# They are skipped by default (see pytest.ini). Run them on purpose:  pytest -m integration
import pytest

from mylc import config

pytestmark = [pytest.mark.integration, pytest.mark.skipif(not config.API_KEY, reason="NVIDIA_API_KEY is not set")]


def test_the_real_model_answers():
    from mylc.models import get_model

    reply = get_model(temperature=0, max_tokens=20).invoke("Reply with only the word: pong")
    assert "pong" in str(reply.content).lower()  # check the idea, not the exact wording


def test_the_files_agent_uses_a_tool_and_finds_the_answer():
    from mylc.agent import build_agent
    from mylc.evals.scoring import final_answer, tool_names

    result = build_agent().invoke({"messages": [{"role": "user", "content": "Which Python files are in the workspace?"}]})
    messages = result["messages"]
    assert "list_files" in tool_names(messages)
    assert "inventory.py" in final_answer(messages)
