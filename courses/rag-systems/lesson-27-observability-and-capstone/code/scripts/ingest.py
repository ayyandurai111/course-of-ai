# ingest.py: keep the index in step with the folder. Only new or changed files are processed again.
# Usage: python ingest.py [folder] [--contextual] [--full]
import hashlib
import json
import os
import pathlib
import sys

from rag.ingestion import chunking
from rag.ingestion import contextual
from rag.ingestion import docs
from rag.retrieval import embed
from rag.security import scanner
from rag.retrieval import store
from rag import config

MANIFEST = str(config.VAR_DIR / "manifest.json")  # remembers a fingerprint (hash) of every file we indexed


def file_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    root = pathlib.Path(args[0] if args else str(config.DATA_DIR))
    old = {} if "--full" in sys.argv or not os.path.exists(MANIFEST) else json.load(open(MANIFEST))
    if "--full" in sys.argv:
        for source in store.sources():
            store.purge_source(source)

    current = {
        p.relative_to(root).as_posix(): file_hash(p)
        for p in sorted(root.rglob("*"))
        if p.is_file() and p.suffix.lower() in docs.SUPPORTED
    }
    removed = [s for s in old if s not in current]
    changed = [s for s, h in current.items() if old.get(s) != h]

    for source in removed:
        store.purge_source(source)  # chunks AND caches
    for source in changed:
        store.delete_source(source)  # remove the OLD chunks of this file first, or they stay searchable
        documents = docs.load_file(root, root / source)
        chunks = [c for c in chunking.make_chunks(documents) if not scanner.scan(c["text"])]
        if "--contextual" in sys.argv:
            chunks = contextual.add_context(chunks, documents)
        store.add_chunks(chunks, embed.embed_chunks(chunks))

    json.dump(current, open(MANIFEST, "w"), indent=2)
    print(f"changed or new: {changed}\nremoved: {removed}\nchunks in store: {store.count()}")


main()
