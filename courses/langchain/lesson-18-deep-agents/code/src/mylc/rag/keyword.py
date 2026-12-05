# rag/keyword.py: keyword search with BM25, written out so you can see how it works.
# Embeddings find the same MEANING in different words. Keyword search finds the exact WORDS (names, codes, numbers).
# LangChain has no first-party BM25 retriever, so this is a small version of our own.
import math
import re


def tokenize(text: str) -> list:
    return re.findall(r"\w+", text.lower())


def keyword_search(query: str, docs: list, k: int = 4, k1: float = 1.5, b: float = 0.75) -> list:
    """Rank docs (objects with .page_content) by BM25. Returns (doc, score) pairs, best first.
    k1: how fast repeating a word stops adding to the score.  b: how much long texts are held back."""
    if not docs:
        return []
    tokenized = [tokenize(d.page_content) for d in docs]
    n = len(docs)
    avg_len = sum(len(t) for t in tokenized) / n or 1
    document_frequency = {}
    for tokens in tokenized:
        for term in set(tokens):
            document_frequency[term] = document_frequency.get(term, 0) + 1

    scored = []
    for doc, tokens in zip(docs, tokenized):
        score = 0.0
        for term in set(tokenize(query)):
            tf = tokens.count(term)
            if tf == 0:
                continue
            df = document_frequency[term]
            idf = math.log(1 + (n - df + 0.5) / (df + 0.5))  # rare words count more
            score += idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * len(tokens) / avg_len))
        if score > 0:
            scored.append((doc, score))
    scored.sort(key=lambda pair: -pair[1])
    return scored[:k]
