# Your turn: Hooks

Ask your teacher to add one hook for YOUR agent's goal. Some ideas: block a tool when its arguments hold a word you never want, write one line to a file after every tool call, or print a warning when a run uses more than a number of tool calls that you choose. Decide with your teacher what it does and what message the agent sees.

Test it: run a task that should trigger your hook, and a task that should not. Check that the first is blocked or changed, and the second passes untouched.

Think: of the rules your agent has now, which ones are only in the prompt but must hold every time? Which of them should move into hooks?

A good result: you can point to one line in the output that your hook caused.

Your agent can now: run rules before tools, after tools and when it stops, so the important rules hold every time.
