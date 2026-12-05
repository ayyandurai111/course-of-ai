"""traced_run.py: run the documents agent and send the trace to LangSmith.
Needs a free LangSmith account and an API key in .env (see .env.example). Run: python scripts/traced_run.py"""
import sys

from mylc import config
from mylc.agent import build_rag_agent
from mylc.observability import describe_status, traced, tracing_status
from mylc.rag.vectorstore import load_chunks, load_store

status = tracing_status()
print(describe_status(status))
if not status["has_key"]:
    print("\nTo try it: make a free account at https://smith.langchain.com, create an API key,")
    print("and put LANGSMITH_API_KEY=... in your .env file (the lines are in .env.example).")
    sys.exit(1)

question = " ".join(sys.argv[1:]) or "Can I return a tent after 50 days, and how much is express shipping?"
agent = build_rag_agent(load_store(), load_chunks())
with traced(tags=["lesson-22"], metadata={"purpose": "course demo"}):
    result = agent.invoke(
        {"messages": [{"role": "user", "content": question}]},
        config={"recursion_limit": config.RECURSION_LIMIT},
    )
print("\nAnswer:", result["messages"][-1].content)
print(f"\nOpen https://smith.langchain.com and look for the project '{status['project']}' (tag: lesson-22).")
