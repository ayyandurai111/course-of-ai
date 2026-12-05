# test_evals.py: fast checks of the scoring. No network, no model and no key are needed.
from types import SimpleNamespace

import pytest

from mylc.evals.scoring import contains_all, contains_any, match_trajectory, score_case, tool_names


def ai(text="", tools=()):
    return SimpleNamespace(content=text, tool_calls=[{"name": name} for name in tools])


def test_tool_names_are_collected_in_order():
    messages = [ai(tools=["a", "b"]), ai(tools=["a"]), ai("done")]
    assert tool_names(messages) == ["a", "b", "a"]


def test_the_four_trajectory_modes():
    assert match_trajectory(["a", "b"], ["a", "b"], "strict")
    assert not match_trajectory(["b", "a"], ["a", "b"], "strict")
    assert match_trajectory(["b", "a"], ["a", "b"], "unordered")
    assert match_trajectory(["a", "b", "c"], ["a", "b"], "superset")
    assert not match_trajectory(["a"], ["a", "b"], "superset")
    assert match_trajectory(["a"], ["a", "b"], "subset")
    assert not match_trajectory(["a", "c"], ["a", "b"], "subset")


def test_an_unknown_mode_is_an_error():
    with pytest.raises(ValueError):
        match_trajectory([], [], "fuzzy")


def test_answer_checks_ignore_case():
    assert contains_all("The window is 60 DAYS", ["60", "days"])
    assert contains_any("Cannot do that", ["no", "cannot"])


def test_a_case_passes_only_when_tools_and_answer_are_both_right():
    case = {"question": "q", "expected_tools": ["search_docs"], "mode": "superset", "must_include": ["60"]}
    good = [ai(tools=["search_docs"]), ai("60 days")]
    wrong_answer = [ai(tools=["search_docs"]), ai("30 days")]
    no_search = [ai("60 days")]
    assert score_case(case, good)["passed"]
    assert not score_case(case, wrong_answer)["passed"]
    assert not score_case(case, no_search)["passed"]
