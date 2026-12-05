# rag/vectorstore.py: steps 3 and 4 of RAG. Turn each chunk into a vector (embed) and keep the vectors (store).
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_nvidia_ai_endpoints import NVIDIAEmbeddings

from mylc import config
from mylc.rag.loaders import load_documents
from mylc.rag.splitter import split


def make_embeddings():
    """truncate='END' cuts a text that is too long for the model, instead of raising an error."""
    return NVIDIAEmbeddings(model=config.EMBED_MODEL, truncate="END")


def load_chunks() -> list:
    """The chunks of all documents. It is deterministic, so you get the same chunks every time."""
    return split(load_documents())


def build_store(chunks):
    """Embed every chunk and put the vectors in a store. This calls the embedding model."""
    store = InMemoryVectorStore(make_embeddings())
    store.add_documents(chunks)
    return store


def save_store(store, path=None):
    path = path or config.INDEX_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    store.dump(str(path))
    return path


def load_store(path=None):
    """Load a saved store. Only the question needs embedding now, not all the chunks."""
    path = path or config.INDEX_PATH
    if not path.exists():
        raise FileNotFoundError(f"No index at {path}. Run: python scripts/ingest.py")
    return InMemoryVectorStore.load(str(path), make_embeddings())
