# chunking.py: cut long documents into small pieces (chunks) that can be searched one by one.
import hashlib
import re


def _id(source, n, text):
    return hashlib.sha1(f"{source}|{n}|{text}".encode()).hexdigest()[:12]


def split_fixed(text, size=500, overlap=100):
    """Cut every `size` characters, and let each piece repeat the last `overlap` characters of the one before."""
    if overlap >= size:
        raise ValueError("overlap must be smaller than size")
    pieces, start = [], 0
    while start < len(text):
        pieces.append(text[start : start + size])
        start += size - overlap
    return pieces


def split_by_heading(text, max_size=800):
    """Cut a Markdown text at its headings. A section that is too long falls back to fixed cuts."""
    sections, heading, lines = [], "", []

    def flush():
        body = "\n".join(lines).strip()
        if body:
            sections.append((heading, body))

    for line in text.split("\n"):
        if re.match(r"#{1,4} ", line):
            flush()
            lines.clear()
            heading = line.lstrip("# ").strip()
        else:
            lines.append(line)
    flush()

    pieces = []
    for heading, body in sections:
        if len(body) <= max_size:
            pieces.append((heading, body))
        else:
            pieces += [(heading, part) for part in split_fixed(body, max_size, 100)]
    return pieces


def make_chunks(docs, mode="heading", size=500, overlap=100):
    """Turn documents into chunks. Every chunk keeps its source, page and heading."""
    chunks = []
    for d in docs:
        extra = {k: v for k, v in d.items() if k not in ("text", "source", "page")}
        if mode == "fixed":
            pieces = [("", t) for t in split_fixed(d["text"], size, overlap)]
        else:
            pieces = split_by_heading(d["text"])
        for n, (heading, body) in enumerate(pieces):
            text = f"{heading}\n{body}" if heading else body
            chunks.append(
                {"id": _id(d["source"], n, text), "text": text, "source": d["source"], "page": d["page"], "heading": heading, **extra}
            )
    return chunks


def embed_text(c):
    """The text we embed and keyword-search: the short context note (if any) plus the chunk itself."""
    return (c.get("context", "") + "\n" + c["text"]).strip()


def make_parent_child(docs, child_size=120, child_overlap=20):
    """Search small, answer with big. Each small child chunk remembers its whole parent section."""
    children = []
    for d in docs:
        extra = {k: v for k, v in d.items() if k not in ("text", "source", "page")}
        for n, (heading, body) in enumerate(split_by_heading(d["text"])):
            parent = f"{heading}\n{body}" if heading else body
            for m, piece in enumerate(split_fixed(parent, child_size, child_overlap)):
                children.append(
                    {
                        "id": _id(d["source"], f"{n}.{m}", piece),
                        "text": piece,
                        "parent": parent,
                        "source": d["source"],
                        "page": d["page"],
                        "heading": heading,
                        **extra,
                    }
                )
    return children
