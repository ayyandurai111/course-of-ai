# search_demo.py: search the store by meaning. Try: python search_demo.py "Can I return a tent?"
import sys

from rag.retrieval import embed
from rag.retrieval import store

question = sys.argv[1] if len(sys.argv) > 1 else "Can I return a tent?"
qvec = embed.embed_texts([question], "query")[0]
for c in store.search(qvec, k=3):
    print(f"{c['score']:.3f}  [{c['source']}]  {c['text'][:90]!r}")
