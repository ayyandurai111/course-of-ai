"""multi_demo.py: the same question, answered by a supervisor or by a router.
Try: python scripts/multi_demo.py "Which Python files are in the workspace, and what is the tent return window?"
Flag --pattern supervisor|router"""
import argparse

from mylc import config
from mylc.agent import build_agent, build_rag_agent
from mylc.models import get_model
from mylc.multi.router import route_and_run
from mylc.multi.subagents import build_supervisor, final_text
from mylc.rag.vectorstore import load_chunks, load_store

parser = argparse.ArgumentParser()
parser.add_argument("question", nargs="*")
parser.add_argument("--pattern", choices=["supervisor", "router"], default="supervisor")
args = parser.parse_args()
question = " ".join(args.question) or "Which Python files are in the workspace, and what is the tent return window?"

store, chunks = load_store(), load_chunks()
if args.pattern == "supervisor":
    agent = build_supervisor(store, chunks)
    result = agent.invoke({"messages": [{"role": "user", "content": question}]}, config={"recursion_limit": config.RECURSION_LIMIT})
    messages = getattr(result, "value", result)["messages"]
    called = [m.name for m in messages if getattr(m, "type", "") == "tool"]
    print("Specialists called:", called or "none")
    print("Answer:", final_text(result))
else:
    agents = {"files": build_agent(), "docs": build_rag_agent(store, chunks)}
    specialist, answer = route_and_run(get_model(temperature=0), agents, question)
    print("Router chose:", specialist)
    print("Answer:", answer)
