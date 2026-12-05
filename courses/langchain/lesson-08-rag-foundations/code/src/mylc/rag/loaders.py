# rag/loaders.py: step 1 of RAG. Read files into Document objects.
# A Document has two parts: page_content (the text) and metadata (a dictionary, for example where it came from).
from pathlib import Path

from langchain_core.documents import Document

from mylc import config

TEXT_SUFFIXES = {".md", ".txt"}


def load_documents(folder=None) -> list:
    """Read every .md and .txt file under a folder. The file name goes into metadata['source'] so that
    an answer can say where it came from."""
    folder = Path(folder or config.DOCS_DIR)
    documents = []
    for path in sorted(folder.glob("**/*")):
        if path.is_file() and path.suffix.lower() in TEXT_SUFFIXES:
            text = path.read_text(encoding="utf-8")
            first_line = text.strip().splitlines()[0] if text.strip() else ""
            title = first_line.lstrip("# ").strip()
            documents.append(Document(page_content=text, metadata={"source": path.name, "title": title}))
    return documents
