# evals/scoring.py: score an agent run against a case. Plain Python, so the scoring itself is easy to test.
# The 'trajectory' is the list of tools the agent called. The modes are the same four that the agentevals library uses.
import json
from pathlib import Path

from mylc.streaming import text_of


def load_cases(path) -> list:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def tool_names(messages) -> list:
    """The names of the tools the agent called, in order."""
    names = []
    for message in messages:
        for call in getattr(message, "tool_calls", None) or []:
            names.append(call["name"])
    return names


def match_trajectory(actual: list, expected: list, mode: str = "superset") -> bool:
    if mode == "strict":  # exactly these tools, in this order
        return actual == expected
    if mode == "unordered":  # exactly these tools, in any order
        return sorted(actual) == sorted(expected)
    if mode == "superset":  # at least these tools (extra calls are fine)
        return all(name in actual for name in expected)
    if mode == "subset":  # only these tools (fewer is fine)
        return all(name in expected for name in actual)
    raise ValueError(f"Unknown mode '{mode}'. Use strict, unordered, superset or subset.")


def contains_all(answer: str, parts: list) -> bool:
    return all(part.lower() in answer.lower() for part in parts)


def contains_any(answer: str, parts: list) -> bool:
    return any(part.lower() in answer.lower() for part in parts)


def final_answer(messages) -> str:
    return text_of(messages[-1].content) if messages else ""


def score_case(case: dict, messages) -> dict:
    actual = tool_names(messages)
    answer = final_answer(messages)
    trajectory_ok = match_trajectory(actual, case.get("expected_tools", []), case.get("mode", "superset"))
    answer_ok = contains_all(answer, case.get("must_include", [])) and (
        not case.get("any_of") or contains_any(answer, case["any_of"])
    )
    return {
        "question": case["question"],
        "tools": actual,
        "trajectory_ok": trajectory_ok,
        "answer_ok": answer_ok,
        "passed": trajectory_ok and answer_ok,
        "answer": answer,
    }
