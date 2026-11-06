# build_graph.py: fill the graph from the stored chunks. Run build_index.py first.
from rag.knowledge import graph

print(f"Stored {graph.build()} facts.")
