# code_lean.py: Code Mode with tool discovery. Same question, but the prompt starts small.
# Try: python scripts/code_lean.py 1
import sys

from codemode import tasks
from codemode.code_mode import run_code_mode
from codemode.meter import Meter

task = tasks.TASKS[(int(sys.argv[1]) if len(sys.argv) > 1 else 1) - 1]
print("Question:", task["question"], "\n")
meter = Meter()
answer = run_code_mode(task["question"], meter, lean=True)
print("\nAnswer:", answer)
print("Correct:", tasks.is_correct(task, answer))
print(meter.report())
