# Your turn: Planning, Orchestration, and Multi-Agent Systems

If the lead asks for three helpers in one answer, your agent runs them one after another. Ask your teacher to make them run at the same time with `asyncio.gather`.

Your teacher needs to know three things, so make sure you understand them: the call to the model blocks until the answer comes, so the async client `AsyncOpenAI` is needed; the MCP session must handle two requests at once, so test with a small task first; and the results must still go back in the same order, one `tool` message for each request, each with its own `tool_call_id`.

Test it with a task that really has three independent parts. Is it faster? Do the helpers' answers still arrive in the right order?

Your agent can now: plan a big job, hand parts to helpers with clean context, and use their short answers.
