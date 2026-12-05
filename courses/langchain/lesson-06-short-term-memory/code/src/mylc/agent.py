# agent.py: build the agent. create_agent runs the loop you did by hand in the Tools lesson.
from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy

from mylc.models import get_model
from mylc.schemas import Answer
from mylc.tools import TOOLS

SYSTEM_PROMPT = """You answer questions about the files in a workspace folder.
Look before you answer: use list_files to see what exists and search_text to find things, then read_file.
Use only what the tools return. If the files do not contain the answer, say so.
Keep the final answer short."""


def build_agent(model=None, tools=None, structured=False, **options):
    """model: a chat model (default: get_model).  tools: a list of tools (default: the file tools).
    structured: True makes the agent return an Answer object (in result["structured_response"]).
    options: anything else create_agent accepts, such as middleware or checkpointer (later lessons)."""
    if structured:
        options["response_format"] = ToolStrategy(Answer)  # structured output through a tool call
    return create_agent(
        model or get_model(temperature=0),
        tools=TOOLS if tools is None else tools,
        system_prompt=SYSTEM_PROMPT,
        **options,
    )
