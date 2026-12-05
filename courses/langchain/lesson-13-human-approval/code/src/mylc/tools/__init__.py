# tools/__init__.py: the LangChain tools. Each one wraps a plain function from files.py with @tool.
# The model sees only three things for each tool: its NAME, its DESCRIPTION (the docstring) and its ARGUMENTS
# (the type-hinted parameters). Write the docstrings for the model, not for yourself.
from langchain.tools import tool

from mylc.tools import files


def _safe(function, *args):
    """A tool should give the model a helpful message, not crash the loop. Known mistakes (a bad path, a
    missing file) come back as plain text the model can read and act on."""
    try:
        return function(*args)
    except ValueError as error:
        return str(error)


@tool
def list_files(path: str = ".") -> str:
    """List the files and folders inside one folder of the workspace. Folders end with a slash.
    Use '.' for the top folder. Use this first when you are not sure what exists."""
    return _safe(files.list_files, path)


@tool
def read_file(path: str) -> str:
    """Read one text file from the workspace and return its content. Use list_files first if you are not
    sure of the path. Long files are cut off, and the end of the result says how much was cut."""
    return _safe(files.read_file, path)


@tool
def search_text(text: str, path: str = ".") -> str:
    """Search the .py, .md and .txt files under a folder of the workspace for a piece of text. Returns up to
    20 lines as 'file:line: text'. Use this to find where something is defined before reading whole files."""
    return _safe(files.search_text, text, path)


@tool
def write_file(path: str, content: str) -> str:
    """Create or overwrite a text file in the workspace with the given content. This changes the user's files."""
    return _safe(files.write_file, path, content)


@tool
def delete_file(path: str) -> str:
    """Delete one file from the workspace. This cannot be undone."""
    return _safe(files.delete_file, path)


TOOLS = [list_files, read_file, search_text]  # safe: they only read
RISKY_TOOLS = [write_file, delete_file]  # they change things: ask a person first
