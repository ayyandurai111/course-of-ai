# studio_docs.py: the documents agent for Studio. The index from the RAG Foundations lesson must exist (python scripts/ingest.py).
from mylc.agent import build_rag_agent
from mylc.rag.vectorstore import load_chunks, load_store

agent = build_rag_agent(load_store(), load_chunks())
