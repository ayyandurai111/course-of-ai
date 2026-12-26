# trigger_test.py: run every request in evals/triggers.json and see which skill the model picks.
# Try: python scripts/trigger_test.py
#      python scripts/trigger_test.py examples/weak      (adds a weak skill to the list, to see what it breaks)
import json
import sys

from skillkit import catalog, config, trigger

extra = sys.argv[1:]
skills, skipped = catalog.discover(config.SKILLS_DIR, *extra)
print("Skills the model can see:", ", ".join(s.meta["name"] for s in skills))
if skipped:
    print("Skipped (they have errors):", ", ".join(skipped))

cases = json.loads((config.ROOT / "evals" / "triggers.json").read_text(encoding="utf-8"))
right = 0
for case in cases:
    got = trigger.choose_skill(case["request"], skills) or "none"
    ok = got == case["expect"]
    right += ok
    print(f"{'ok  ' if ok else 'MISS'} expected {case['expect']:14s} got {got:14s} | {case['request'][:60]}")
print(f"\n{right} of {len(cases)} requests picked the right skill.")
