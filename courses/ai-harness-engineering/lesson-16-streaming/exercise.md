# Your turn: Streaming

Ask your teacher to show a short status line while a tool runs, for example `looking at inventory.py ...`, before the tool result arrives, so the person sees progress even when the model is quiet. Decide with your teacher where the line is printed and when it is hidden (for example, when streaming is off).

Test it: run a task that needs two or three tools, with streaming on and then off. The status line should show only with streaming on.

Think: for which of your agent's jobs is streaming the wrong choice? What do you print instead?

A good result: you can tell, just by watching the screen, what the agent is doing at each moment.

Your agent can now: stream its answer while it is written, rebuild tool calls that arrive in pieces, and keep quiet when nobody is watching.
