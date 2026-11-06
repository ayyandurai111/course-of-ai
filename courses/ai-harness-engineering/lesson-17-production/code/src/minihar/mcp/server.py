# mcp/server.py  (the tools live in their own MCP server)
# This file is inside our package called minihar.mcp. The line "from mcp.server..." below still
# means the real MCP library, because we always import with the full name, never a short one.
# Start it by hand with: python -m minihar.mcp.server
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations

from minihar import memory
from minihar.skills import loader
from minihar.tools import files

mcp = MCPServer("minihar-files")

# Labels that say what a tool does. The harness reads them to decide when to ask a person.
READ_ONLY = ToolAnnotations(read_only_hint=True, destructive_hint=False, open_world_hint=False)
WRITES_NOTES = ToolAnnotations(read_only_hint=False, destructive_hint=False, open_world_hint=False)
RUNS_CODE = ToolAnnotations(read_only_hint=False, destructive_hint=True, open_world_hint=True)


def call(fn, *args):
    """The tool functions raise ValueError with a hint for the model. In SDK v2 the model sees the
    message only if it is a ToolError, so we turn one into the other."""
    try:
        return fn(*args)
    except ValueError as e:
        raise ToolError(str(e)) from None


@mcp.tool(annotations=READ_ONLY)
def list_files(path: str) -> str:
    """List the files and folders inside one folder of the workspace. Use this
    first to see what exists. Pass '.' for the workspace folder. Folders end
    with '/'. Does not look inside subfolders."""
    return call(files.list_files, path)


@mcp.tool(annotations=READ_ONLY)
def read_file(path: str) -> str:
    """Read one text file and return its content. Use list_files first if
    you are not sure of the path. Long files are cut off, and the end of
    the result says how much was cut."""
    return call(files.read_file, path)


@mcp.tool(annotations=READ_ONLY)
def search_text(text: str, path: str = ".") -> str:
    """Find lines that contain some exact text, in .py, .md and .txt files,
    including subfolders. Returns up to 20 matches as 'file:line: text'.
    Use this to find where something is before you read a whole file.
    This is plain text matching, not a regular expression."""
    return call(files.search_text, text, path)


@mcp.tool(annotations=READ_ONLY)
def load_skill(name: str, file: str = "SKILL.md") -> str:
    """Load the instructions of one skill, by the name in the skills list.
    Load a skill when the task matches its description, before you start the
    task. With no file it returns the main instructions and lists the skill's
    other files. To read one of those files, pass its path as 'file'."""
    return call(loader.load, name, file)


@mcp.tool(annotations=RUNS_CODE)
def run_skill_script(name: str, script: str, args: str = "") -> str:
    """Run one Python script that belongs to a skill, when the skill's
    instructions tell you to. Only files in that skill's scripts folder can
    run, and the person is asked before every run. 'args' is one string with
    the command-line arguments. The result is the script's output and its
    exit code."""
    return call(loader.run_script, name, script, args)


@mcp.tool(annotations=WRITES_NOTES)
def save_note(note: str) -> str:
    """Save one short note to long-term memory, so a future run can read it.
    Use it for decisions, facts that were hard to find, and the state of the
    task. Do not save secrets or long file contents. One note should be one
    or two sentences."""
    return call(memory.add_note, note)


if __name__ == "__main__":
    # Do not print to standard output: stdio uses it for the protocol. Print to sys.stderr.
    mcp.run(transport="stdio")
