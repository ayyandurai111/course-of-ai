# run.py: give the agent a goal. Try: python scripts/run.py "How many Python files are in the workspace folder?"
import sys

from minihar import loop

print(loop.run_agent(" ".join(sys.argv[1:])))
