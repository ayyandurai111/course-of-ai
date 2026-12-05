# test_graph.py: fast checks of the routing decisions. They are plain functions on dictionaries,
# so no network, no model and no key are needed.
from mylc.graph.state import MAX_ATTEMPTS, has_citation, route_after_check, route_after_classify


def test_a_citation_is_a_file_name_in_square_brackets():
    assert has_citation("Express costs $14.99 [shipping.md].")
    assert not has_citation("Express costs $14.99.")
    assert not has_citation("see [1]")


def test_classify_routes_to_docs_or_files_and_everything_else_is_other():
    assert route_after_classify({"route": "docs"}) == "docs"
    assert route_after_classify({"route": "files"}) == "files"
    assert route_after_classify({"route": "other"}) == "other"
    assert route_after_classify({"route": "something odd"}) == "other"


def test_a_docs_answer_without_a_citation_is_retried():
    state = {"route": "docs", "answer": "It is $14.99.", "attempts": 1}
    assert route_after_check(state) == "retry"


def test_a_docs_answer_with_a_citation_is_done():
    state = {"route": "docs", "answer": "It is $14.99 [shipping.md].", "attempts": 1}
    assert route_after_check(state) == "done"


def test_the_loop_always_ends():
    state = {"route": "docs", "answer": "no citation", "attempts": MAX_ATTEMPTS}
    assert route_after_check(state) == "done"


def test_other_routes_need_no_check():
    assert route_after_check({"route": "files", "answer": "x", "attempts": 0}) == "done"
