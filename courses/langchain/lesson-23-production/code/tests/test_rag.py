# test_rag.py: fast checks of loading and splitting. No network, no model and no key are needed.
import tempfile
from pathlib import Path

from mylc.rag.loaders import load_documents
from mylc.rag.splitter import split


def make_folder(**files):
    folder = Path(tempfile.mkdtemp())
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8")
    return folder


def test_loader_reads_text_files_and_sets_the_source():
    folder = make_folder(**{"a.md": "# Title A\nHello", "b.txt": "Plain text", "c.png": "ignored"})
    docs = load_documents(folder)
    assert [d.metadata["source"] for d in docs] == ["a.md", "b.txt"]
    assert docs[0].metadata["title"] == "Title A"


def test_chunks_are_not_longer_than_the_limit():
    folder = make_folder(**{"a.md": ("word " * 200)})
    chunks = split(load_documents(folder), chunk_size=100, chunk_overlap=0)
    assert len(chunks) > 1
    assert all(len(c.page_content) <= 100 for c in chunks)


def test_chunks_keep_the_source_and_get_a_start_index():
    folder = make_folder(**{"a.md": ("sentence number one. " * 40)})
    chunks = split(load_documents(folder), chunk_size=120, chunk_overlap=20)
    assert all(c.metadata["source"] == "a.md" for c in chunks)
    assert chunks[0].metadata["start_index"] == 0
    assert chunks[1].metadata["start_index"] > 0
