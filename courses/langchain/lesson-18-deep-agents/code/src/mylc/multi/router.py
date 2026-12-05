# multi/router.py: the ROUTER pattern. One cheap classification step picks the specialist; then that specialist answers.
# There is no supervisor loop: fewer model calls, but no conversation between the specialists.
from typing import Literal

from pydantic import BaseModel, Field

from mylc import config
from mylc.multi.subagents import final_text


class Route(BaseModel):
    """The specialist that should answer a question."""

    specialist: Literal["files", "docs", "none"] = Field(
        description="'files' for questions about the user's workspace files, 'docs' for Northwind Outfitters policies "
        "(returns, shipping, warranty, FAQ), 'none' for anything else."
    )


def pick(agents: dict, specialist: str):
    """The agent for a specialist name, or None."""
    return agents.get(specialist)


def route_and_run(model, agents: dict, question: str):
    """Returns (specialist, answer). The structured-output call from the Structured Output lesson does the routing."""
    route = model.with_structured_output(Route).invoke(f"Which specialist should answer this question?\n\n{question}")
    agent = pick(agents, route.specialist)
    if agent is None:
        return route.specialist, "I can help with the workspace files and the Northwind documents only."
    result = agent.invoke({"messages": [{"role": "user", "content": question}]}, config={"recursion_limit": config.RECURSION_LIMIT})
    return route.specialist, final_text(result)
