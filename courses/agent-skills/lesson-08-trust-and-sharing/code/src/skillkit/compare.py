# compare.py  (Lesson 6: run the same skills on several models and score what happened)
import re

from skillkit import config, trigger
from skillkit.meter import Meter
from skillkit.skill_agent import run_agent


def trigger_scores(models, skills, cases, client=None):
    """For each model: how many requests picked the right skill, and which ones missed."""
    out = {}
    for model in models:
        right, misses = 0, []
        for case in cases:
            got = trigger.choose_skill(case["request"], skills, model=model, client=client) or "none"
            if got == case["expect"]:
                right += 1
            else:
                misses.append({"request": case["request"], "expected": case["expect"], "got": got})
        out[model] = {"right": right, "total": len(cases), "misses": misses}
    return out


def expand_goal(goal):
    """Replace {file:path} with the content of that file."""
    return re.sub(r"\{file:([^}]+)\}", lambda m: (config.ROOT / m.group(1)).read_text(encoding="utf-8"), goal)


def check_run(task, answer, trace):
    """Did the run do what the task expected? Each answer is yes or no. (Scored by plain code, not by a model.)"""
    loaded = [t["args"].get("name") for t in trace if t["tool"] == "load_skill" and t["ok"]]
    ran_script = any(t["tool"] == "run_script" and t["ok"] for t in trace)
    expect = task["expect_skill"]
    skill_ok = (not loaded) if expect == "none" else (expect in loaded)
    script_ok = ran_script == task["expect_script"]
    text_ok = all(t.lower() in (answer or "").lower() for t in task["expect_text"])
    return {"skill": skill_ok, "script": script_ok, "answer": text_ok, "all": skill_ok and script_ok and text_ok}


def agent_checks(models, library, tasks, client=None):
    out = {}
    for model in models:
        out[model] = {}
        for task in tasks:
            trace, meter = [], Meter()
            try:
                answer = run_agent(expand_goal(task["goal"]), library, model=model, client=client, meter=meter, trace=trace, verbose=False)
                result = check_run(task, answer, trace)
                result["tokens_sent"] = meter.prompt_tokens
            except Exception as e:  # an API error for one model must not lose the other results
                result = {"error": str(e)[:200], "all": False}
            out[model][task["id"]] = result
    return out
