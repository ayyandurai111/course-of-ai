# graph/workflow.py: the same job as a multi-agent system, but as a GRAPH where YOU decide the steps.
#   START -> classify -> docs  -> (citation missing? try again) -> END
#                     -> files -> END
#                     -> decline -> END
from langgraph.graph import END, START, StateGraph

from mylc import config
from mylc.graph.state import Route, State, route_after_check, route_after_classify


def build_workflow(classify, answer_docs, answer_files, checkpointer=None):
    """The three helpers are plain functions that take the question and return text, so this graph can be tested
    without a model: classify(question) -> 'docs' | 'files' | 'other'."""

    def classify_node(state: State):
        route = classify(state["question"])
        return {"route": route, "attempts": 0, "log": [f"classified as {route}"]}

    def docs_node(state: State):
        question = state["question"]
        if state["attempts"] > 0:  # a retry: say what was missing
            question += "\n(Reminder: name the source file in square brackets after each fact, like [shipping.md].)"
        attempt = state["attempts"] + 1
        return {"answer": answer_docs(question), "attempts": attempt, "log": [f"docs agent answered (try {attempt})"]}

    def files_node(state: State):
        return {"answer": answer_files(state["question"]), "log": ["files agent answered"]}

    def decline_node(state: State):
        return {"answer": "I can help with the Northwind documents and the workspace files only.", "log": ["declined"]}

    graph = StateGraph(State)
    graph.add_node("classify", classify_node)
    graph.add_node("docs", docs_node)
    graph.add_node("files", files_node)
    graph.add_node("decline", decline_node)

    graph.add_edge(START, "classify")  # a normal edge: always go from A to B
    graph.add_conditional_edges("classify", route_after_classify, {"docs": "docs", "files": "files", "other": "decline"})
    graph.add_conditional_edges("docs", route_after_check, {"retry": "docs", "done": END})  # a loop back to itself
    graph.add_edge("files", END)
    graph.add_edge("decline", END)
    return graph.compile(checkpointer=checkpointer)  # compile checks the structure; this is where a checkpointer goes


def default_workflow(store, chunks, checkpointer=None):
    """The real helpers: the router from the Multi-Agent lesson and the two agents from earlier lessons."""
    from mylc.agent import build_agent, build_rag_agent
    from mylc.models import get_model
    from mylc.multi.subagents import final_text

    router = get_model(temperature=0).with_structured_output(Route)
    docs_agent, files_agent = build_rag_agent(store, chunks), build_agent()

    def ask(agent, text):
        result = agent.invoke({"messages": [{"role": "user", "content": text}]}, config={"recursion_limit": config.RECURSION_LIMIT})
        return final_text(result)

    return build_workflow(
        classify=lambda question: router.invoke(f"Which specialist should answer this question?\n\n{question}").route,
        answer_docs=lambda text: ask(docs_agent, text),
        answer_files=lambda text: ask(files_agent, text),
        checkpointer=checkpointer,
    )
