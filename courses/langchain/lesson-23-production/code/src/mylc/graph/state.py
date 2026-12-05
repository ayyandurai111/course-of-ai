# graph/state.py: the STATE of the workflow, and the small functions that decide where to go next.
# The decisions are plain Python on a dictionary, so they are easy to test.
import operator
import re
from typing import Annotated, Literal

from pydantic import BaseModel, Field
from typing_extensions import TypedDict

MAX_ATTEMPTS = 2


class State(TypedDict):
    """The shared data of one run. Each node reads it and returns only the keys it wants to change."""

    question: str
    route: str
    answer: str
    attempts: int
    log: Annotated[list[str], operator.add]  # a REDUCER: new entries are ADDED to the list, not written over it


class Route(BaseModel):
    """Which specialist should answer."""

    route: Literal["docs", "files", "other"] = Field(
        description="'docs' for Northwind Outfitters policies, 'files' for the user's workspace files, 'other' for anything else."
    )


def has_citation(text: str) -> bool:
    """True if the answer names a source file in square brackets, like [shipping.md]."""
    return bool(re.search(r"\[[\w.-]+\.(?:md|txt)\]", text))


def route_after_classify(state: State) -> str:
    return state["route"] if state["route"] in ("docs", "files") else "other"


def route_after_check(state: State) -> str:
    """After the docs answer: finish, or go back and try again (but never more than MAX_ATTEMPTS times)."""
    if state["route"] != "docs":
        return "done"
    if has_citation(state["answer"]) or state["attempts"] >= MAX_ATTEMPTS:
        return "done"
    return "retry"
