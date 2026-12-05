# test_tools.py: fast checks for the file tools. No network, no model, no key needed.
import tempfile
from pathlib import Path

from mylc import config
from mylc.tools import TOOLS, files


def make_workspace(**contents):
    """A temporary workspace, so the tests never depend on your sample files."""
    folder = Path(tempfile.mkdtemp())
    for name, text in contents.items():
        path = folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    config.WORKSPACE = folder
    return folder


def test_list_files_marks_folders_with_a_slash():
    make_workspace(**{"a.py": "x = 1\n", "sub/b.txt": "hi\n"})
    assert files.list_files(".").splitlines() == ["a.py", "sub/"]


def test_read_file_error_lists_the_files_that_exist():
    make_workspace(**{"a.py": "x = 1\n", "b.py": "y = 2\n"})
    try:
        files.read_file("nothing.txt")
    except ValueError as e:
        assert "a.py, b.py" in str(e)
    else:
        raise AssertionError("expected a ValueError")


def test_read_file_says_when_it_cut_the_text():
    make_workspace(**{"big.txt": "x" * (files.MAX_CHARS + 50)})
    assert "Cut off: 50 more characters" in files.read_file("big.txt")


def test_search_text_shows_file_and_line():
    make_workspace(**{"a.py": "one\ntwo TODO\n", "sub/b.md": "TODO here\n"})
    found = files.search_text("TODO").splitlines()
    assert "a.py:2: two TODO" in found
    assert "sub/b.md:1: TODO here" in found


def test_the_tools_have_names_descriptions_and_arguments_for_the_model():
    for t in TOOLS:
        assert t.name and t.description and t.args, t.name
    names = {t.name for t in TOOLS}
    assert names == {"list_files", "read_file", "search_text"}


def test_a_tool_returns_a_hint_instead_of_crashing():
    make_workspace(**{"a.py": "x = 1\n"})
    read_file = next(t for t in TOOLS if t.name == "read_file")
    message = read_file.invoke({"path": "nothing.txt"})  # run a tool yourself, just like the agent does
    assert "No file at 'nothing.txt'" in message


# ---- The workspace fence: the tools must never leave the workspace folder ----


def outside_file():
    secret = Path(tempfile.mkdtemp()) / "secret.txt"
    secret.write_text("TOP-SECRET\n", encoding="utf-8")
    return secret


def refused(fn, *args):
    try:
        fn(*args)
    except ValueError as e:
        assert "outside the workspace folder" in str(e)
    else:
        raise AssertionError("expected the fence to refuse this path")


def test_an_absolute_path_is_refused():
    make_workspace(**{"a.py": "x = 1\n"})
    secret = outside_file()
    refused(files.read_file, str(secret))
    refused(files.list_files, str(secret.parent))


def test_dot_dot_cannot_climb_out_of_the_workspace():
    make_workspace(**{"a.py": "x = 1\n"})
    refused(files.read_file, "../../../../../../etc/passwd")
    refused(files.list_files, "..")


def test_normal_paths_inside_the_workspace_still_work():
    make_workspace(**{"a.py": "x = 1\n", "sub/b.txt": "hi\n"})
    assert files.read_file("sub/b.txt") == "hi\n"
    assert files.read_file("sub/../a.py") == "x = 1\n"
