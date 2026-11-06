# evals/trial.py  (Lesson 11: run ONE task in this process, and print the result as one JSON line)
# The runner starts this file once for every trial, in a fresh process with its own settings
# (MINIHAR_WORKSPACE, MINIHAR_VAR), so no trial can see what another trial did.
import asyncio
import json
import sys

from minihar import loop


def main(goal):
    answer = asyncio.run(loop.run_once(goal))
    print(json.dumps({"answer": answer, "tokens": loop.TOKENS["read"]}))


if __name__ == "__main__":
    main(" ".join(sys.argv[1:]))
