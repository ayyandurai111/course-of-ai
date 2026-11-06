# Your turn: Self-Checking

Ask your teacher to add one more check to `src/minihar/verify.py` that fits YOUR agent's goal. For example: every number in the answer must also appear in a tool result, or every quoted word must be found in a file the agent read, or a JSON answer must parse. Decide with your teacher what message goes back to the agent.

Test it: ask a question where the agent is likely to make something up, and a question where it is not. The first should send the answer back, and the second should pass at once.

Think: what mistake does your new check still miss? What would catch that one?

A good result: you see `check failed:` for a bad answer and no failure for a good one.

Your agent can now: check its own answer against what it really saw, fix it up to a set limit, and hand over only answers that pass.
