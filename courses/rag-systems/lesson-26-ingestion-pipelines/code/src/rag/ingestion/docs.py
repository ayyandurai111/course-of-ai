# docs.py: read files from a folder into plain text, and remember where each text came from.
import csv
import pathlib
import re
from html.parser import HTMLParser

IMAGES = {".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED = {".txt", ".md", ".html", ".htm", ".pdf", ".csv"} | IMAGES


class _HtmlText(HTMLParser):
    """Keep the visible text of a web page. Skip scripts, styles, menus and footers."""

    def __init__(self):
        super().__init__()
        self.parts, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "nav", "footer"):
            self.skip += 1
        elif tag in ("p", "br", "div", "li", "h1", "h2", "h3", "h4", "tr"):
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "nav", "footer"):
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def clean(text):
    """Remove noise: odd characters, repeated spaces, too many blank lines."""
    text = text.replace("\r\n", "\n").replace("\x00", "")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def read_file(path):
    """Return a list of pages: [{"text": ..., "page": number or None}]."""
    p = pathlib.Path(path)
    ext = p.suffix.lower()
    if ext == ".pdf":
        from pypdf import PdfReader

        pages = PdfReader(str(p)).pages
        return [{"text": clean(pg.extract_text() or ""), "page": i + 1} for i, pg in enumerate(pages)]
    if ext in IMAGES:
        import images  # only needed when there are pictures

        return [{"text": clean("Image: " + images.describe_image(p)), "page": None, "image": str(p)}]
    if ext == ".csv":
        # A table does not search well as raw commas. Turn every row into a sentence-like line.
        with open(p, encoding="utf-8", newline="") as f:
            rows = ["; ".join(f"{key}: {value}" for key, value in row.items()) for row in csv.DictReader(f)]
        return [{"text": "\n\n".join(rows), "page": None}]
    raw = p.read_text(encoding="utf-8", errors="ignore")
    if ext in (".html", ".htm"):
        parser = _HtmlText()
        parser.feed(raw)
        raw = "".join(parser.parts)
    return [{"text": clean(raw), "page": None}]


def _groups(relative_path):
    """Who may read this file? A file at the top is "public". A file in a folder is for that folder's group."""
    parts = relative_path.parts
    return ["public"] if len(parts) == 1 else [parts[0]]


def load_file(folder, path):
    """Read ONE file (so we can re-index only the files that changed)."""
    folder, p = pathlib.Path(folder), pathlib.Path(path)
    relative = p.relative_to(folder)
    return [
        {"source": relative.as_posix(), "page": page["page"], "text": page["text"], **({"image": page["image"]} if "image" in page else {}), "allowed_groups": _groups(relative)}
        for page in read_file(p)
        if page["text"]
    ]


def load_folder(folder):
    """Read every supported file under a folder. Each item keeps its source file, page and who may read it."""
    folder = pathlib.Path(folder)
    docs = []
    for p in sorted(folder.rglob("*")):
        if p.is_file() and p.suffix.lower() in SUPPORTED:
            docs += load_file(folder, p)
    return docs
