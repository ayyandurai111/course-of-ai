"""notes_server.py: a small MCP server. It is a separate PROGRAM that offers three tools to any MCP client.
Your agent starts it as a child process and talks to it over standard input and output (the 'stdio' transport).
The notes live in this process's memory, so they last as long as the server runs."""
from fastmcp import FastMCP

from mylc.mcp.notes import NoteBook

mcp = FastMCP("notes")
book = NoteBook()


@mcp.tool
def add_note(title: str, text: str) -> str:
    """Save a short note under a title. Saving the same title again replaces the note."""
    return book.add(title, text)


@mcp.tool
def list_notes() -> str:
    """List the titles of all saved notes."""
    return book.titles()


@mcp.tool
def read_note(title: str) -> str:
    """Read one note by its exact title."""
    return book.read(title)


if __name__ == "__main__":
    mcp.run()  # the default transport is stdio
