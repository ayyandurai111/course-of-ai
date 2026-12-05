"""graph_demo.py: run the workflow and watch which nodes run.
Try: python scripts/graph_demo.py "How much is express shipping?"
Flags: --diagram (print the graph as a Mermaid diagram)   --history (list the saved checkpoints)"""
import argparse

from mylc.graph.workflow import default_workflow
from mylc.memory.short_term import make_checkpointer, thread_config
from mylc.rag.vectorstore import load_chunks, load_store

parser = argparse.ArgumentParser()
parser.add_argument("question", nargs="*")
parser.add_argument("--diagram", action="store_true")
parser.add_argument("--history", action="store_true")
args = parser.parse_args()
question = " ".join(args.question) or "How much is express shipping?"

graph = default_workflow(load_store(), load_chunks(), checkpointer=make_checkpointer())
if args.diagram:
    print(graph.get_graph().draw_mermaid())

config = thread_config("graph-1")
start = {"question": question, "route": "", "answer": "", "attempts": 0, "log": []}
final = {}
for step in graph.stream(start, config, stream_mode="updates"):  # one chunk per node that ran
    for node, update in step.items():
        print(f"[{node}] {update.get('log', [''])[-1]}")
        final.update(update)
print("\nAnswer:", final.get("answer"))

if args.history:
    print("\nSaved checkpoints (newest first):")
    for snapshot in graph.get_state_history(config):
        print("  next node:", snapshot.next or "(finished)")
