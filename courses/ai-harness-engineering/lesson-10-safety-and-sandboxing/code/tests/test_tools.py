# test_tools.py: fast checks for the file tools. No network, no model, no key needed.
import tempfile
from pathlib import Path

from minihar import config
from minihar.tools import files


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


def test_list_files_error_gives_a_hint():
    make_workspace(**{"a.py": "x = 1\n"})
    try:
        files.list_files("a.py")
    except ValueError as e:
        assert "workspace folder" in str(e)
    else:
        raise AssertionError("expected a ValueError")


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
    text = files.read_file("big.txt")
    assert "Cut off: 50 more characters" in text


def test_search_text_shows_file_and_line_inside_the_workspace():
    make_workspace(**{"a.py": "one\ntwo TODO\n", "sub/b.md": "TODO here\n"})
    found = files.search_text("TODO").splitlines()
    assert "a.py:2: two TODO" in found
    assert "sub/b.md:1: TODO here" in found


def test_search_text_with_no_match_says_so():
    make_workspace(**{"a.py": "one\n"})
    assert files.search_text("zzz").startswith("No matches for 'zzz'")


def test_the_sample_workspace_has_a_clear_longest_python_file():
    config.WORKSPACE = config.ROOT / "workspace"
    sizes = {n: len(files.read_file(n).splitlines()) for n in files.list_files(".").splitlines() if n.endswith(".py")}
    ordered = sorted(sizes.values())
    assert len(sizes) == 3
    assert ordered[-1] > ordered[-2]  # one file is clearly the longest
