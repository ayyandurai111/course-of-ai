# streaming.py: small helpers for printing a stream.


def text_of(content) -> str:
    """The text of a message or a chunk. content is a string, or (for some providers) a list of blocks."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(part.get("text", "") for part in content if isinstance(part, dict))
    return ""


def format_chunk(mode: str, chunk):
    """One printable line for a chunk of the 'updates' or 'custom' stream mode, or None for other modes."""
    if mode == "custom":
        return f"[progress] {chunk}"
    if mode == "updates" and isinstance(chunk, dict):
        return f"[step] {', '.join(chunk.keys())}"
    return None
