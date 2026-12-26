# sandbox_demo.py: run five small pieces of code in the sandbox. No model, no key, no cost.
# Each one shows one wall. Read what comes back.
import os

from codemode import sandbox, tools

# A secret that lives in YOUR program. The sandbox must never see it.
os.environ["DEMO_SECRET"] = "this-must-stay-here"

CASES = [
    ("1. normal work, using a tool", "print(len(list_products()), 'products; the first is', list_products()[0]['name'])"),
    ("2. try to read your secret", "import os\nprint(os.environ['DEMO_SECRET'])"),
    ("3. try to read a file", "print(open('/etc/hostname').read())"),
    ("4. a loop that never ends (stopped after 2 seconds)", "while True:\n    pass"),
    ("5. ask for far too much memory", "x = 'a' * (10 ** 10)\nprint(len(x))"),
]

for title, code in CASES:
    result = sandbox.run(code, tools.FUNCTIONS, timeout=2)
    print(f"\n{title}\n  code : {code.splitlines()[0]}\n  reply: {result.output.strip()}")
