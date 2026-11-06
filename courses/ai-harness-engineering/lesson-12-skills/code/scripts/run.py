# run.py: give the agent a goal. Try: python scripts/run.py "Which file in the workspace folder is the longest?"
import asyncio
import sys

from minihar import loop

asyncio.run(loop.main(" ".join(sys.argv[1:])))
