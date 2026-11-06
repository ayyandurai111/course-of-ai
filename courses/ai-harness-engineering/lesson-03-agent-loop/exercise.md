# Your turn: The Agent Loop

The loop should stop if the model repeats the same tool call again and again with the same input.

Ask your teacher to add that rule to your agent (in `src/minihar/loop.py`). Decide the details together: how many repeats are too many (the lesson suggests 3), and what message the user should see, for example "Stopped: the agent keeps repeating the same call."

Test it with `python scripts/run.py`: ask your agent to read a file that does not exist, and ask your teacher to lower `MAX_STEPS` so you can see which rule stops the run first.

Think: why is a repeated call a sign that the agent is stuck, and why is it better to stop than to keep trying?

Your agent can now: run a loop that calls the model, uses a tool, calls again, and stops safely (a step limit and a repeat guard).
