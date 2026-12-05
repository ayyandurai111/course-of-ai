# mcp/notes.py: the logic of a tiny notebook. It is plain Python with no MCP in it, so it is easy to test.
# servers/notes_server.py wraps it as MCP tools. Errors are returned as TEXT, because a tool result is text the model reads.


class NoteBook:
    MAX_TITLE = 80
    MAX_TEXT = 2000

    def __init__(self):
        self.notes = {}

    def add(self, title: str, text: str) -> str:
        title, text = title.strip(), text.strip()
        if not title or not text:
            return "Both a title and a text are needed."
        if len(title) > self.MAX_TITLE:
            return f"The title is too long (more than {self.MAX_TITLE} characters)."
        if len(text) > self.MAX_TEXT:
            return f"The note is too long (more than {self.MAX_TEXT} characters)."
        self.notes[title] = text
        return f"Saved the note '{title}'."

    def read(self, title: str) -> str:
        if title in self.notes:
            return self.notes[title]
        known = ", ".join(sorted(self.notes)) or "none yet"
        return f"No note called '{title}'. Titles: {known}"

    def titles(self) -> str:
        return "\n".join(f"- {t}" for t in sorted(self.notes)) or "No notes yet."
