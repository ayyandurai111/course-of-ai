# hang_demo.py: run code that never ends, to see why Lesson 4 is needed. Stop it with Ctrl+C.
from codemode import runner, tools

print("Running code with a loop that never ends. Press Ctrl+C to stop it.")
print(runner.run_code("while True:\n    pass", tools.FUNCTIONS))
