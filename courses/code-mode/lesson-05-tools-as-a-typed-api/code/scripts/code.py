# code.py: ask the shop agent the same question, but let it write code. Compare the cost with direct.py.
# Try: python scripts/code.py            (task 1)
#      python scripts/code.py 2          (task 2)
import sys

from codemode import tasks
from codemode.code_mode import run_code_mode
from codemode.meter import Meter

number = int(sys.argv[1]) if len(sys.argv) > 1 else 1
task = tasks.TASKS[number - 1]
print("Question:", task["question"], "\n")

meter = Meter()
answer = run_code_mode(task["question"], meter)

print("\nAnswer:", answer)
print("Correct:", tasks.is_correct(task, answer))
print(meter.report())
