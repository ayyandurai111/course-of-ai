# tools/rag_tool.py: retrieval as a TOOL. The agent decides when to search, what to search for, and whether to search again.
from langchain.tools import tool

from mylc.rag.retriever import search


def make_search_tool(store, chunks, mode="hybrid", rerank=False):
    """Build the tool around a store. response_format='content_and_artifact' means the function returns TWO things:
    the text the model reads (content) and the raw chunks (artifact), which stay on the ToolMessage for your program
    (for citations, checks or logs) but are not shown to the model."""

    @tool(response_format="content_and_artifact")
    def search_docs(query: str):
        """Search the company documents (returns, shipping, warranty, FAQ) and return the best passages.
        Each passage starts with its source file name in square brackets. Search again with different words
        if the first result does not answer the question."""
        found = search(store, chunks, query, mode=mode, rerank=rerank)
        if not found:
            return "No passages found.", []
        text = "\n\n".join(f"[{d.metadata['source']}] {' '.join(d.page_content.split())}" for d in found)
        return text, found

    return search_docs
