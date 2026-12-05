# test_deep.py: fast checks of the subagent description. No network, no model and no key are needed.
from mylc.deep.deep_agent import DEEP_PROMPT, researcher_spec


def test_the_subagent_spec_has_what_deep_agents_needs():
    spec = researcher_spec(["a-tool"])
    assert {"name", "description", "system_prompt", "tools"} <= set(spec)
    assert spec["tools"] == ["a-tool"]


def test_the_main_prompt_names_the_subagent_and_the_report_file():
    assert "researcher" in DEEP_PROMPT and "/report.md" in DEEP_PROMPT
