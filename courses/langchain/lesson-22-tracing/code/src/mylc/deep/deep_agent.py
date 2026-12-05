# deep/deep_agent.py: a DEEP AGENT. create_deep_agent adds planning, a virtual file system and the ability to
# hand work to subagents (through a built-in 'task' tool), around a normal LangChain agent.
from mylc.models import get_model
from mylc.tools.rag_tool import make_search_tool

DEEP_PROMPT = """You are an analyst for Northwind Outfitters.
Plan first: write a short to-do list before you start. Hand every document lookup to the 'researcher' subagent, one
focused question at a time. When you have the facts, write the finished report to /report.md, then give the user a
three-sentence summary. Use only facts the researcher found, and keep the source file names."""

RESEARCHER_PROMPT = """You are a researcher. Use the search_docs tool to find facts in the Northwind documents.
Return only facts you found, as short bullets, each followed by its source file in square brackets.
If the documents do not say, answer 'not found'."""


def researcher_spec(tools: list) -> dict:
    """A subagent is described by a dictionary. The main agent chooses it by its name and description.
    The model is left out, so it uses the main agent's model."""
    return {
        "name": "researcher",
        "description": "Looks up facts in the Northwind documents and returns short bullets with source file names. Give it ONE focused question.",
        "system_prompt": RESEARCHER_PROMPT,
        "tools": tools,
    }


def build_deep_agent(store, chunks, **options):
    from deepagents import create_deep_agent  # a separate package: pip install deepagents

    search = make_search_tool(store, chunks)
    return create_deep_agent(
        model=get_model(temperature=0, max_tokens=1500),
        system_prompt=DEEP_PROMPT,
        subagents=[researcher_spec([search])],
        **options,
    )
