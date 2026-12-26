# compare_models.py: run the same skills on several models. Makes real model calls, so it takes a few minutes.
# Which models? See src/skillkit/models.py. Try: python scripts/compare_models.py
import json

from skillkit import catalog, config
from skillkit.compare import agent_checks, trigger_scores
from skillkit.loader import SkillLibrary
from skillkit.models import get_models

models = get_models()
skills = catalog.discover()[0]
cases = json.loads((config.ROOT / "evals" / "triggers.json").read_text(encoding="utf-8"))
tasks = json.loads((config.ROOT / "evals" / "tasks.json").read_text(encoding="utf-8"))
print("Models:", ", ".join(models), "\n")

print("PART 1: does the model pick the right skill from the catalog?")
scores = trigger_scores(models, skills, cases)
for model, s in scores.items():
    print(f"  {model}: {s['right']} of {s['total']}")
    for m in s["misses"]:
        print(f"      MISS expected {m['expected']}, got {m['got']}: {m['request'][:50]}")

print("\nPART 2: does the model use the skill the right way? (loaded it / ran the script / right answer)")
checks = agent_checks(models, SkillLibrary(skills), tasks)
for model, by_task in checks.items():
    print(f"  {model}")
    for task_id, r in by_task.items():
        if "error" in r:
            print(f"      {task_id:9s} ERROR {r['error']}")
        else:
            mark = lambda ok: "yes" if ok else "NO "  # noqa: E731
            print(f"      {task_id:9s} skill {mark(r['skill'])} script {mark(r['script'])} answer {mark(r['answer'])} | tokens sent {r['tokens_sent']}")

(config.ROOT / "results.json").write_text(json.dumps({"triggers": scores, "agent": checks}, indent=2), encoding="utf-8")
print("\nSaved results.json.")
