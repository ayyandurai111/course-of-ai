"""ingest.py: load the documents, split them, embed the chunks and save the index.
Run this again whenever the documents change.   Run: python scripts/ingest.py"""
from mylc import config
from mylc.rag.loaders import load_documents
from mylc.rag.splitter import split
from mylc.rag.vectorstore import build_store, save_store

documents = load_documents()
chunks = split(documents)
sizes = [len(c.page_content) for c in chunks]
print(f"{len(documents)} documents -> {len(chunks)} chunks (shortest {min(sizes)}, longest {max(sizes)} characters)")

store = build_store(chunks)  # embeds every chunk
path = save_store(store)
print(f"Saved the index to {path.relative_to(config.ROOT)}")
