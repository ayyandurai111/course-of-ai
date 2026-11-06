# similarity_demo.py: which sentence is closest in meaning to the question?
from rag.retrieval import embed

question = "Can I send back a tent I do not like?"
sentences = [
    "Tents can be returned within 60 days if they were pitched at most once.",
    "Standard shipping takes 3 to 5 business days.",
    "Backpacks have a lifetime warranty on stitching.",
    "Our store opens at 9 in the morning.",
]
qvec = embed.embed_texts([question], "query")[0]
svecs = embed.embed_texts(sentences, "passage")
print("vector length:", len(qvec), "\n")
for score, s in sorted(((embed.cosine(qvec, v), s) for v, s in zip(svecs, sentences)), reverse=True):
    print(f"{score:.3f}  {s}")
