# memory.py  (Lesson 8: notes that survive after a run ends)
from datetime import date

from minihar import config

MAX_NOTE_LINES = 40  # load only the newest notes
MAX_NOTE_CHARS = 500


def notes_block():
    """The newest notes, as text to add at the END of the system prompt."""
    if not config.NOTES_PATH.is_file():
        return ""
    lines = config.NOTES_PATH.read_text(encoding="utf-8").splitlines()
    newest = "\n".join(lines[-MAX_NOTE_LINES:])
    return "\n\nNotes from earlier runs (they may be out of date):\n" + newest


def add_note(note):
    """Add one short line to the notes file. Raises ValueError with a hint for the model."""
    note = note.strip()
    if not note:
        raise ValueError("The note is empty. Write one or two sentences.")
    if len(note) > MAX_NOTE_CHARS:
        raise ValueError(
            f"The note is {len(note)} characters. Keep it under "
            f"{MAX_NOTE_CHARS}. Shorten it and try again."
        )
    config.VAR_DIR.mkdir(parents=True, exist_ok=True)
    with open(config.NOTES_PATH, "a", encoding="utf-8") as f:
        f.write(f"- {date.today().isoformat()}: {note}\n")
    return "Saved."
