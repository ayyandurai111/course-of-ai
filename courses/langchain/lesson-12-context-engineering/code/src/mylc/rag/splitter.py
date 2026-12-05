# rag/splitter.py: step 2 of RAG. Cut the documents into chunks small enough to search and to fit in a prompt.
from langchain_text_splitters import RecursiveCharacterTextSplitter

from mylc import config


def split(documents, chunk_size=None, chunk_overlap=None) -> list:
    """Cut each document into chunks. The splitter tries the biggest separators first (blank lines, then
    new lines, then spaces), so it keeps paragraphs together when it can. Every chunk keeps the metadata
    of its document, and add_start_index=True adds metadata['start_index'], the chunk's position in the file."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size or config.CHUNK_SIZE,
        chunk_overlap=config.CHUNK_OVERLAP if chunk_overlap is None else chunk_overlap,
        add_start_index=True,
    )
    return splitter.split_documents(documents)
