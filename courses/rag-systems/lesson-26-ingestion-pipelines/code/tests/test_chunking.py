from rag.ingestion import chunking


def test_each_heading_becomes_its_own_chunk():
    docs = [{"source": "faq.md", "page": None, "text": "# Tents\nReturn a tent in 30 days.\n\n# Shoes\nReturn shoes in 14 days."}]
    chunks = chunking.make_chunks(docs)
    texts = [c["text"] for c in chunks]
    assert len(chunks) == 2
    assert any("tent" in t for t in texts) and any("shoes" in t for t in texts)


def test_every_chunk_remembers_its_source():
    docs = [{"source": "a.md", "page": None, "text": "# A\nfirst\n\n# B\nsecond"}]
    assert all(c["source"] == "a.md" for c in chunking.make_chunks(docs))
