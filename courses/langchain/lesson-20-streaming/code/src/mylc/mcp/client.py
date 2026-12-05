# mcp/client.py: connect to an MCP server with LangChain's MCPAdapter (a beta feature: it can change).
from mylc import config

SERVER_PATH = config.ROOT / "servers" / "notes_server.py"

NOTES_PROMPT = """You are a note-taking assistant. Use the notes tools to save, list and read notes.
Check with list_notes before you say that a note does not exist. Keep answers short."""


def make_adapter(target=None):
    """target can be: a Path to a script (started as a child process, stdio), an http(s) URL string
    (Streamable HTTP), an in-process FastMCP server, or a dict that names several servers.
    A plain string is accepted only if it is a URL, so a string that comes from a config file
    or from a model can never start a program by accident."""
    from langchain.mcp import MCPAdapter

    return MCPAdapter(target or SERVER_PATH)
