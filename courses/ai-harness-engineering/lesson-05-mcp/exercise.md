# Your turn: MCP and Integrations

Your tools now live in a separate MCP server (`src/minihar/mcp/server.py`). Ask your teacher to add one more tool, `file_info`, to the SERVER only. It should return the size in bytes and the number of lines as structured output, two named numbers, like `count_files`. Ask for a good docstring, and ask your teacher to keep the logic in `src/minihar/tools/files.py` like the other tools.

Ask your teacher NOT to change `src/minihar/loop.py`, the client. Run your agent with `python scripts/run.py` and ask: "Which file in the workspace folder is the longest?" The right answer is `inventory.py`.

If your agent uses the new tool, you have seen the point of MCP: the agent did not change, and it got a new ability.

Think about this: if the agent never calls `file_info`, where would you look first? Remember that the model knows the tool only by its docstring.

If you have Node installed, you can also ask your teacher to show you the tools of your server with the MCP Inspector, without the agent.

Your agent can now: get its tools from a server instead of having them written inside it, and gain a new tool by changing only the server.
