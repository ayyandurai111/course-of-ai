# test_retrieval.py: fast checks of keyword search and rank fusion. They use plain stand-in objects,
# so no network, no model and no key are needed.
from types import SimpleNamespace

from mylc.rag.fusion import doc_key, reciprocal_rank_fusion
from mylc.rag.keyword import keyword_search, tokenize


def chunk(text, source="a.md", start=0):
    return SimpleNamespace(page_content=text, metadata={"source": source, "start_index": start})


def test_tokenize_lowercases_and_splits_on_punctuation():
    assert tokenize("PO boxes, 3 to 5 days!") == ["po", "boxes", "3", "to", "5", "days"]


def test_keyword_search_finds_the_rare_exact_word():
    docs = [chunk("standard shipping is free"), chunk("express orders cannot go to PO boxes", start=1)]
    best, score = keyword_search("PO boxes", docs, k=1)[0]
    assert best is docs[1] and score > 0


def test_keyword_search_returns_nothing_when_no_word_matches():
    assert keyword_search("kayak", [chunk("tents and bags")]) == []
    assert keyword_search("anything", []) == []


def test_a_rare_word_counts_more_than_a_common_one():
    docs = [chunk("the shipping the cost the days"), chunk("kayak the", start=1), chunk("the the the", start=2)]
    ranked = [d for d, _ in keyword_search("kayak the", docs)]
    assert ranked[0] is docs[1]


def test_fusion_rewards_a_chunk_found_by_both_searches():
    a, b, c = chunk("a", start=1), chunk("b", start=2), chunk("c", start=3)
    merged = reciprocal_rank_fusion([[a, b], [c, b]])
    assert merged[0] is b  # b is in both lists, so it wins


def test_fusion_treats_the_same_chunk_as_one_and_can_limit_the_result():
    a1, a2 = chunk("a", start=1), chunk("a", start=1)
    assert doc_key(a1) == doc_key(a2)
    merged = reciprocal_rank_fusion([[a1], [a2], [chunk("z", start=9)]], top=1)
    assert len(merged) == 1
