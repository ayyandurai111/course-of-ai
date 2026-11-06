# cache_demo.py: see how similar two questions look to the embedding model.
# Same meaning should score high. A DIFFERENT meaning with almost the same words can score high too. That is the danger.
from rag import config
from rag.retrieval import embed

pairs = [
    ("How many days do I have to return a tent?", "What is the return period for a tent?"),
    ("Can I return shoes within 14 days?", "Can I return shoes after 14 days?"),
    ("How much is express shipping?", "How much is standard shipping?"),
]
print(f"threshold for reusing an answer: {config.SEM_THRESHOLD}\n")
for a, b in pairs:
    va, vb = embed.embed_texts([a, b], "query")
    sim = embed.cosine(va, vb)
    print(f"{sim:.3f}  {'REUSE' if sim >= config.SEM_THRESHOLD else 'ask again':<9} {a!r}  vs  {b!r}")
