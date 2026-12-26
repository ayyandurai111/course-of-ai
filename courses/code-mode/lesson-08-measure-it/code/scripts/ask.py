# ask.py: ask your own question. The mode is chosen for you, or you can choose it.
# Try: python scripts/ask.py "How many orders are pending?"
#      python scripts/ask.py --mode direct "How many orders are pending?"
import sys

from codemode import agent, discovery
from codemode.meter import Meter

args = sys.argv[1:]
mode = "auto"
if args[:1] == ["--mode"]:
    mode, args = args[1], args[2:]

registry = discovery.full_registry()
chosen = agent.choose_mode(registry) if mode == "auto" else mode
print(f"mode: {chosen}\n")
meter = Meter()
print(agent.run(" ".join(args), mode, registry, meter))
print("\n" + meter.report())
