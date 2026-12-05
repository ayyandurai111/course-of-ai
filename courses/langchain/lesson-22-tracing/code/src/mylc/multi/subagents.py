# multi/subagents.py: the SUBAGENTS pattern. A main agent (the supervisor) calls specialist agents as if they were tools.
from langchain.tools import tool

from mylc import config
from mylc.agent import build_agent, build_rag_agent


def final_text(result) -> str:
    """The text of the last message of an agent run. (invoke gives a dict, or in newer versions an object with .value.)"""
    messages = getattr(result, "value", result)["messages"]
    content = messages[-1].content
    if isinstance(content, str):
        return content
    return " ".join(part.get("text", "") for part in content if isinstance(part, dict))


def make_subagent_tool(name: str, description: str, agent):
    """Wrap an agent as a tool. The supervisor sees ONLY the name, the description and the one argument.
    What it gets back is only the subagent's FINAL message: everything else the subagent did stays hidden."""

    @tool(name, description=description)
    def ask(question: str) -> str:
        result = agent.invoke(
            {"messages": [{"role": "user", "content": question}]},
            config={"recursion_limit": config.RECURSION_LIMIT},
        )
        return final_text(result)

    return ask


SUPERVISOR_PROMPT = """You coordinate two specialists and answer the user with their help.
- ask_files_agent knows the files in the user's workspace folder.
- ask_docs_agent knows the Northwind Outfitters documents: returns, shipping, warranty and FAQ.
A specialist sees ONLY the question you send it, not this conversation, so make each question complete and clear.
For a question with two parts, ask the right specialist for each part. Combine their answers.
Keep the source file names the specialists give you. For anything else, answer briefly yourself."""


def build_supervisor(store, chunks, **options):
    files_tool = make_subagent_tool(
        "ask_files_agent",
        "Ask the files specialist a question about the files in the user's workspace folder (code and notes). Send one complete question.",
        build_agent(),
    )
    docs_tool = make_subagent_tool(
        "ask_docs_agent",
        "Ask the documents specialist a question about Northwind Outfitters policies: returns, shipping, warranty and FAQ. Send one complete question.",
        build_rag_agent(store, chunks),
    )
    options["system_prompt"] = SUPERVISOR_PROMPT
    return build_agent(tools=[files_tool, docs_tool], **options)
