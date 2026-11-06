# Your turn: Context Engineering

Trimming helps, but a very long task can still fill the window. Ask your teacher to add a function `compact(messages)` to `src/minihar/context.py`. It asks the model for a short summary of the work so far, and then starts a new list of messages from that summary.

Decide with your teacher what the summary must keep (decisions, file names and open problems) and what it must leave out (raw file contents). The new list must start with a user message that holds the original goal and the summary.

Think: when should `compact` run? Every summary loses detail, so it should only run when trimming is not enough. When you test it, remember the old messages may have to be turned into plain text before they are summarized.

Your agent can now: keep its context small by trimming old results and, when needed, compacting its history.
