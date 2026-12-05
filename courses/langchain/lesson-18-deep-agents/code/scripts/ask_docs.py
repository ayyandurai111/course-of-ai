"""ask_docs.py: ask a question about the documents and watch the agent search.
Try: python scripts/ask_docs.py "Can I return a tent after 50 days, and how much is express shipping?"
Flags: --mode vector|keyword|hybrid   --rerank"""
import argparse

from mylc import config
from mylc.agent import build_rag_agent
from mylc.rag.vectorstore import load_chunks, load_store

parser = argparse.ArgumentParser()
parser.add_argument("question", nargs="*")
parser.add_argument("--mode", default="hybrid", choices=["vector", "keyword", "hybrid"])
parser.add_argument("--rerank", action="store_true")
args = parser.parse_args()
question = " ".join(args.question) or "What is the return window for tents?"

agent = build_rag_agent(load_store(), load_chunks(), mode=args.mode, rerank=args.rerank)
sources = []
for step in agent.stream(
    {"messages": [{"role": "user", "content": question}]},
    config={"recursion_limit": config.RECURSION_LIMIT},
    stream_mode="updates",
):
    for _name, update in step.items():
        for message in (update.get("messages", []) if isinstance(update, dict) else []):
            message.pretty_print()
            for doc in getattr(message, "artifact", None) or []:  # the raw chunks the tool attached
                sources.append(f"{doc.metadata['source']} @{doc.metadata['start_index']}")

print("\nChunks the agent saw:", ", ".join(sources) or "none (it answered without searching)")
