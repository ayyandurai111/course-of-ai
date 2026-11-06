# build_index.py: read, cut, (optionally add context), embed, store.
# Usage: python build_index.py [folder] [--contextual] [--parent]
import sys

from rag.ingestion import chunking
from rag.ingestion import contextual
from rag.ingestion import docs
from rag.retrieval import embed
from rag.security import scanner
from rag.retrieval import store
from rag import config

args = [a for a in sys.argv[1:] if not a.startswith("--")]
folder = args[0] if args else str(config.DATA_DIR)
documents = docs.load_folder(folder)
chunks = chunking.make_parent_child(documents) if "--parent" in sys.argv else chunking.make_chunks(documents)
# Quarantine: never index a chunk that looks like an attack.
clean = []
for c in chunks:
    issues = scanner.scan(c["text"])
    if issues:
        print(f"QUARANTINED {c['source']}: {issues}")
        with open(config.VAR_DIR / "quarantine.log", "a", encoding="utf-8") as log:
            log.write(f"{c['source']}\t{issues}\t{c['text'][:200]!r}\n")
    else:
        clean.append(c)
chunks = clean
if "--contextual" in sys.argv:
    chunks = contextual.add_context(chunks, documents)
vectors = embed.embed_chunks(chunks)
store.add_chunks(chunks, vectors)
print(f"Stored {len(chunks)} chunks from {len(documents)} documents. Total in store: {store.count()}")
