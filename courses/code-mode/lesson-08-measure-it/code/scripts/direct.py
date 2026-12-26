# direct.py: ask the shop agent a question the normal way (one tool call at a time) and show what it cost.
# Try: python scripts/direct.py            (uses the first task)
#      python scripts/direct.py 2          (uses task number 2)
import sys

from codemode import tasks
from codemode.direct_loop import run_direct
from codemode.meter import Meter

number = int(sys.argv[1]) if len(sys.argv) > 1 else 1
task = tasks.TASKS[number - 1]
print("Question:", task["question"], "\n")

meter = Meter()
answer = run_direct(task["question"], meter)

print("\nAnswer:", answer)
print("Correct:", tasks.is_correct(task, answer))
print(meter.report())
