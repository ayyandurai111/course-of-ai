# portability_report.py: what does a skill need, and what happens in an agent that cannot do it? No model call.
# Try: python scripts/portability_report.py skills/expense-report
#      python scripts/portability_report.py examples/portability/expense-strict
import sys

from skillkit.capabilities import Capabilities
from skillkit.parser import load_skill
from skillkit.portable import fit, needs, report

folder = sys.argv[1] if len(sys.argv) > 1 else "skills/expense-report"
skill = load_skill(folder)
print(f"Skill: {skill.meta['name']}")
print("Needs:", ", ".join(sorted(needs(skill))) or "nothing special")

print("\nChecks:")
for f in report(folder) or ["nothing found"]:
    print("  ", f)

print("\nIn an agent that cannot run scripts:")
for line in fit(folder, Capabilities(run_scripts=False)) or ["no problems"]:
    print("  ", line)
