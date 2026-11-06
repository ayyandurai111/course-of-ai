# build_index.py: read the documents, cut them, embed them, and store them.
import sys

from rag.ingestion import chunking
from rag.ingestion import docs
from rag.retrieval import embed
from rag.retrieval import store
from rag import config

folder = sys.argv[1] if len(sys.argv) > 1 else str(config.DATA_DIR)
documents = docs.load_folder(folder)
chunks = chunking.make_chunks(documents)
vectors = embed.embed_texts([c["text"] for c in chunks])
store.add_chunks(chunks, vectors)
print(f"Stored {len(chunks)} chunks from {len(documents)} documents. Total in store: {store.count()}")
