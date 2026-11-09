# mcp/server.py  (Lesson 5: the tools live in their own MCP server)
# This file is inside our package called minihar.mcp. The line "from mcp.server..." below still
# means the real MCP library, because we always import with the full name, never a short one.
# Start it by hand with: python -m minihar.mcp.server
from typing import TypedDict

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

from minihar.tools import files

mcp = MCPServer("minihar-files")


def call(fn, *args):
    """The tool functions raise ValueError with a hint for the model. In SDK v2 the model sees the
    message only if it is a ToolError, so we turn one into the other."""
    try:
        return fn(*args)
    except ValueError as e:
        raise ToolError(str(e)) from None


# ---- Tools: actions the model can ask for ----


@mcp.tool()
def list_files(path: str) -> str:
    """List the files and folders inside one folder of the workspace. Use this
    first to see what exists. Pass '.' for the workspace folder. Folders end
    with '/'. Does not look inside subfolders."""
    return call(files.list_files, path)


@mcp.tool()
def read_file(path: str) -> str:
    """Read one text file and return its content. Use list_files first if
    you are not sure of the path. Long files are cut off, and the end of
    the result says how much was cut."""
    return call(files.read_file, path)


@mcp.tool()
def search_text(text: str, path: str = ".") -> str:
    """Find lines that contain some exact text, in .py, .md and .txt files,
    including subfolders. Returns up to 20 matches as 'file:line: text'.
    Use this to find where something is before you read a whole file.
    This is plain text matching, not a regular expression."""
    return call(files.search_text, text, path)


# Structured output: the return type says what the result looks like.
# The SDK turns it into an outputSchema, and sends the values as structuredContent
# (plus a text copy, so a client that only reads text still works).
class FileCount(TypedDict):
    files: int
    folders: int


@mcp.tool()
def count_files(path: str) -> FileCount:
    """Count the files and the folders directly inside one folder of the
    workspace. Use this when you only need the numbers, not the names. Pass
    '.' for the workspace folder. Does not look inside subfolders."""
    return call(files.count_files, path)


# ---- A resource: data the APP chooses to load (minihar skips it on purpose) ----


@mcp.resource("minihar://limits")
def limits() -> str:
    """The size limits of the tools in this server, as plain text."""
    return f"read_file cuts a file after {files.MAX_CHARS} characters. search_text shows at most 20 matches."


# ---- A prompt: a ready-made request the USER picks (minihar skips it on purpose) ----


@mcp.prompt()
def review_file(path: str) -> str:
    """Ask for a short review of one file."""
    return f"Read the file '{path}' with read_file. Then tell me in five short lines what it does and one thing to improve."


if __name__ == "__main__":
    # Do not print to standard output here or in a tool: stdio uses it for the protocol.
    # To debug, print to sys.stderr.
    mcp.run(transport="stdio")
