# test_rag_tool.py: fast checks of the search tool, with a fake store. No network, no model and no key are needed.
from types import SimpleNamespace

from mylc.tools.rag_tool import make_search_tool


def chunk(text, source, start=0):
    return SimpleNamespace(page_content=text, metadata={"source": source, "start_index": start})


class FakeStore:
    def __init__(self, docs):
        self.docs = docs

    def similarity_search(self, query, k=4, filter=None):
        return self.docs[:k]


def test_the_tool_has_a_name_and_a_description_for_the_model():
    tool = make_search_tool(FakeStore([]), [], mode="vector")
    assert tool.name == "search_docs" and tool.description and "query" in tool.args


def test_the_result_names_the_source_file():
    docs = [chunk("Tents can be returned within 60 days.", "refund-policy.md")]
    tool = make_search_tool(FakeStore(docs), docs, mode="vector")
    text = tool.invoke({"query": "tent return"})
    assert "[refund-policy.md]" in text and "60 days" in text


def test_no_result_gives_a_clear_message():
    tool = make_search_tool(FakeStore([]), [], mode="vector")
    assert tool.invoke({"query": "kayak"}) == "No passages found."
