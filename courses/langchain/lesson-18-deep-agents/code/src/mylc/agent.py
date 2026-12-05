# agent.py: build the agents. create_agent runs the loop you did by hand in the Tools lesson.
from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy

from mylc.models import get_model
from mylc.schemas import Answer
from mylc.tools import TOOLS

SYSTEM_PROMPT = """You answer questions about the files in a workspace folder.
Look before you answer: use list_files to see what exists and search_text to find things, then read_file.
Use only what the tools return. If the files do not contain the answer, say so.
Keep the final answer short."""

MEMORY_PROMPT = SYSTEM_PROMPT + """
You also have long-term memory. At the start of a conversation, call recall to see what you know about the user.
When the user tells you something worth keeping, call remember."""

RAG_PROMPT = """You answer questions about Northwind Outfitters using the search_docs tool.
Search before you answer any question about the company. For a question with two parts, search for each part.
Answer ONLY from the passages you found, and name the source file in square brackets after each fact, like [shipping.md].
If the passages do not contain the answer, say you could not find it in the documents. Do not guess.
Keep the answer short. Questions that are not about the company (small talk, simple maths) need no search."""


def build_agent(model=None, tools=None, structured=False, **options):
    """model: a chat model (default: get_model).  tools: a list of tools (default: the file tools).
    structured: True makes the agent return an Answer object (in result["structured_response"]).
    options: anything else create_agent accepts: checkpointer, store, context_schema, middleware ..."""
    if structured:
        options["response_format"] = ToolStrategy(Answer)  # structured output through a tool call
    options.setdefault("system_prompt", SYSTEM_PROMPT)
    return create_agent(
        model or get_model(temperature=0),
        tools=TOOLS if tools is None else tools,
        **options,
    )


def build_memory_agent(store, checkpointer=None, **options):
    """An agent with the file tools AND long-term memory tools. The store is shared by every thread."""
    from mylc.memory.long_term import Context
    from mylc.tools.memory import MEMORY_TOOLS

    if checkpointer is not None:
        options["checkpointer"] = checkpointer
    options["system_prompt"] = MEMORY_PROMPT
    return build_agent(tools=TOOLS + MEMORY_TOOLS, store=store, context_schema=Context, **options)


def build_rag_agent(store, chunks, mode="hybrid", rerank=False, **options):
    """An agent whose only tool searches your documents."""
    from mylc.tools.rag_tool import make_search_tool

    options["system_prompt"] = RAG_PROMPT
    return build_agent(tools=[make_search_tool(store, chunks, mode=mode, rerank=rerank)], **options)
