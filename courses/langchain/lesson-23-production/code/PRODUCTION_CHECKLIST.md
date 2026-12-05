# Production checklist

Go through this list before real people use your agent. Tick a line only when you have checked it for YOUR agent.

## Versions and secrets
- [ ] Every package is pinned to a version you tested (`pip freeze > requirements.lock`), including LangChain, LangGraph and Deep Agents.
- [ ] You read the release notes before each upgrade. Beta features (`langchain.mcp`, model router, auto mode) are wrapped so a change cannot break everything.
- [ ] No key is in code or in git. Keys come from environment variables or a secret manager, and you know how to rotate each one.

## Cost and limits
- [ ] `ModelCallLimitMiddleware` and `ToolCallLimitMiddleware` are on, with numbers you chose on purpose (the Guardrails lesson).
- [ ] `max_tokens` is set on every model, and old context is cleared or summarized (the Context Engineering lesson).
- [ ] You know the cost of a typical run (look at token counts in a trace).

## Reliability
- [ ] Tool retries only for tools that are safe to repeat. Risky tools are not retried blindly (the Fault Tolerance lesson).
- [ ] A fallback model is set for the main model, and you tested that it works.
- [ ] Every outside call has a timeout.

## Safety
- [ ] Risky tools need human approval (the Human Approval lesson), and the tools have their own fences (the Tools lesson).
- [ ] Personal data and secrets are filtered (the Guardrails lesson). Nothing sensitive is saved in memory.
- [ ] You tested prompt injection: a document that gives orders (the Guardrails lesson). Third-party tools (MCP) are trusted on purpose, not by default.

## Quality
- [ ] Fast unit tests run on every change (the Testing lesson). Evals run before each release, and you compare with the last run.
- [ ] Every real failure you find becomes a new case in the eval dataset.

## State and data
- [ ] In-memory checkpointer, store and vector store are replaced by durable ones (databases).
- [ ] Thread ids and memory namespaces include the user id, so people never see each other's data.
- [ ] You know how to delete a user's data, and how to rebuild the index when documents change.

## Watching it run
- [ ] Tracing is on with tags and metadata (the Tracing lesson), and you decided what may be sent to a tracing service.
- [ ] Someone looks at failed runs regularly, and knows how to turn the agent off.

## Deploying
- [ ] `langgraph dev` works locally. `langgraph up` (Docker) runs the production-like stack.
- [ ] You chose where it runs: LangSmith Deployments (`langgraph deploy`), your own servers (`langgraph build`), or your own web service around the agent.
