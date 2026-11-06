# Your turn: Tool Design

Your agent needs a new tool, `file_info`: it takes a path and returns the file size in bytes and the number of lines.

Ask your teacher to add it. Tell them what you want from the tool's description (what it does, when to use it, what comes back), what error message the model should get when the file does not exist, and that the result must be short.

Then ask your agent: "Which file in the workspace folder is the longest?" It will need to call your tool more than once, so check that each result is small and cheap. The right answer is `inventory.py`, with 44 lines. Your teacher also adds a test for `file_info` to `tests/test_tools.py`, so you can check it without the model.

Think: which of your three description sentences helped the model most?

Your agent can now: use tools that are well described, return short results and give helpful errors.
