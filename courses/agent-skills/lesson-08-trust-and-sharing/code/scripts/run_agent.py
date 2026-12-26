# run_agent.py: an agent that sees a catalog and loads skills when it needs them.
# Try: python scripts/run_agent.py
#      python scripts/run_agent.py "Make an expense report from samples/expenses.csv"
import sys

from skillkit import catalog
from skillkit.loader import SkillLibrary
from skillkit.meter import Meter
from skillkit.skill_agent import run_agent

goal = " ".join(sys.argv[1:]) or "Make an expense report from samples/expenses.csv"
library = SkillLibrary(catalog.discover()[0])
meter, trace = Meter(), []
print("Task:", goal, "\n")
print(run_agent(goal, library, meter=meter, trace=trace))
print("\nSkill actions:", " -> ".join(t["tool"] for t in trace) or "none")
print(meter.report())
