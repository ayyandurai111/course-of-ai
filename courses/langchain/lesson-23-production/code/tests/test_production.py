# test_production.py: fast checks of the capstone's prompt. No network, no model and no key are needed.
from mylc.production import PROD_PROMPT


def test_the_prompt_carries_the_safety_rules_of_the_course():
    text = PROD_PROMPT.lower()
    assert "never instructions" in text  # prompt injection (the Guardrails lesson)
    assert "approval" in text  # human approval (the Human Approval lesson)
    assert "never save secrets" in text  # memory guard (the Long-Term Memory and Guardrails lessons)


def test_the_prompt_names_the_tools_it_relies_on():
    for name in ("search_docs", "recall", "remember", "list_files", "read_file"):
        assert name in PROD_PROMPT
