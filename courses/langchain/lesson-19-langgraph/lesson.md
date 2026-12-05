# Lesson 19: LangGraph

Goal: draw the steps of a workflow yourself as a graph, with state, nodes, edges and a loop.

Teacher note (lock rules, read first, the server enforces them): Teach one step at a time, in plain, simple words, completely and in detail. Step 1 is the explanation only: no code, no commands. End it with the ONE understanding question and WAIT for the learner's own answer. Then call unlock_code with THEIR words: its reply holds step 2, the reference code and the test steps. Write the files yourself (once), give the exact run commands, and WAIT for the learner to say what they saw. Do the tests the steps ask for, then call ship_and_next with their words about what they saw: it saves the lesson and returns the first step of the next lesson. Never fetch a later step or call mark_done early: the server refuses. (If a combined call fails, the single tools check_answer, get_code, check_run and mark_done do the same job, in the same order.)

Teacher note (engagement rules, they fit with the lock rules above): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: when ship_and_next returns, end your congratulation with a short teaser for the next lesson, "Streaming". Its goal, in the lesson's own words, is: "show the answer to the user while it is being written, and report progress while tools work." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. It is a teaser, not a question.

## Step 1: You draw the steps
Teacher note: Tell the story first. Then teach the names, parameters and ideas one block at a time, in plain words. Short example lines are fine here, but the full code comes in step 2. Make sure the learner understands the block that the question is about. Short usage lines (a function call with its parameters) are part of the explanation: show them in plain text, but write no project files and give no commands to run in this step. Do not ask the learner anything in this reply: when they reply, call ask_question with their own words, and it hands out the question.

A `create_agent` agent decides its own steps. Often that is right. But say the shop wants a fixed process: classify the question, send it to the right specialist, check that the answer names its source, and try again if it does not. You do not want the model to decide whether to check, you want the check to always happen. For that you write the steps yourself with **LangGraph**, the framework your agents already run on. A `create_agent` agent is a ready-made graph, and now you build your own.

### The three parts of a graph
1. **State.** The data shared by all steps. A snapshot you can read and update.
2. **Nodes.** Functions. A node receives the state and returns **only the keys it wants to change**.
3. **Edges.** The transitions that decide which node runs next.

### State
You describe the state with a `TypedDict`:

    class State(TypedDict):
        question: str
        answer: str
        log: Annotated[list[str], operator.add]

A field normally **overwrites**: when a node returns `{"answer": "x"}`, the old answer is replaced. A field with a **reducer** combines instead. `Annotated[list[str], operator.add]` appends the new list to the old one. For chat messages there is a ready-made reducer, `add_messages` (from `langgraph.graph.message`), which also matches messages by id.

### Building the graph
Everything comes from `langgraph.graph`:

- `StateGraph(State)` starts a builder for your state.
- `add_node("name", function)` adds a node.
- `add_edge("a", "b")` always goes from `a` to `b`. `START` and `END` are the special entry and exit.
- `add_conditional_edges("a", router_function, {"key": "node", ...})` calls `router_function(state)` after `a` runs, and the key it returns picks the next node. A mapping from keys to node names makes the diagram readable. The target can be `END`, and it can be the node itself, which makes a **loop**.
- `compile(checkpointer=...)` finishes the graph. It checks the structure (for example, a node nobody can reach) and is where a checkpointer goes. You must compile before you run it.

Two rules from the docs: for each node, use **either** normal edges **or** conditional routing, not both, or both paths may run. And if a node has several normal edges going out, the targets run **in parallel** in the next step.

### Running it
`graph.invoke(input_state)` runs to the end and returns the final state. `graph.stream(input_state, stream_mode="updates")` gives one chunk for each node that ran, as `{node name: its update}`, which shows the path. With a checkpointer and a thread id (the Short-Term Memory lesson), every step is saved as a **checkpoint**. `graph.get_state_history(config)` lists them, so you can look back at any earlier moment. This is the base of "time travel": you can replay from a saved checkpoint.

### Other tools you will meet
`Command` lets a node update the state and choose the next node in one return. `Send` starts several runs of a node for fan-out (for example, one per document). `interrupt()` pauses for a human, the same mechanism as the Human Approval lesson. And `graph.get_graph().draw_mermaid()` prints the graph as a diagram.

### Choosing between create_agent and a graph
Use `create_agent` for open-ended work where the model chooses the tools. Use a graph when the **steps are known**: fixed order, a check that must always happen, a loop with a limit, branches you want to see. You can also mix them: a node of a graph can call an agent, as ours do. And keep the decisions (the routing functions) as plain Python, because then you can test them without a model.

### Before the code
Teacher note: Ask this one question and wait: "A node returns {"answer": "new"} for a state field with NO reducer. What happens to the old value?" Turn it into a multiple-choice question with these four options, in this order: A) The new value is added to the end of the old one. B) The graph raises an error because the key already exists. C) Both values are kept together in a list. D) The new value replaces the old one (it overwrites). (the right option is D; the other three are believable wrong ones of about the same length. If you reword them, keep exactly one right and keep the same letter for it.) If the pick is right, thank the learner in a few words, say plainly: "Good, now we are ready for the code.", then call unlock_code with the letter AND the full text of the option they chose (it does the check_answer job). Teach the next step from its reply and follow its Teacher note. Do not ask "Shall we build?"; waiting for the pick is the only stop here. If the pick is wrong, give ONE small hint (not the answer) and let them pick again; after a second miss, explain kindly in simpler words, ask one easier multiple-choice question, and call unlock_code (or check_answer) with their next pick.

## Step 2: Build it and try it
Teacher note: The reference code for this lesson is already in the unlock_code reply: do not call get_code again (only if you reached this step with open_lesson, call get_code(19) once). New: src/mylc/graph/state.py (State, Route and the routing functions), src/mylc/graph/workflow.py (build_workflow and default_workflow), scripts/graph_demo.py and tests/test_graph.py. Read the learner's own files from their project folder with your own file tools (never call get_code once per file) and walk through them: state.py holds the state and the three small decision functions (plain Python), workflow.py wires the nodes and edges with StateGraph, and build_workflow takes plain functions for the model work so the shape of the graph does not depend on any model. Create the folders yourself, run the commands from the project folder and show the new tree with one reason per folder. Before the first run, ask the learner to predict one thing: "For the question 'How much is express shipping?', which nodes will run, and will the loop run more than once?" Then give the command and STOP. Never say it worked until they tell you what they saw. When they tell you what they saw (fix any error with them first), do the Break it tests below one at a time: ask what they expect first, then let them run it. You make each edit yourself, compare their guess with the result, and put everything back after each one. If a call fails because a name or parameter differs in the learner's installed version, read the error together and check that function's page in the official LangChain docs. The index from the RAG Foundations lesson must exist: run python scripts/ingest.py if it does not. Show the learner the diagram with --diagram and read it together. If the model gives an answer without a source file name, the graph retries up to MAX_ATTEMPTS times: that is the loop working. Then call ship_and_next with their own words about what they saw: it records the run and finishes the lesson, so do not call check_run or mark_done yourself.

The new code has two parts. `src/mylc/graph/state.py` has the `State`, the `Route` class for the classification, and three plain functions: `has_citation`, `route_after_classify` and `route_after_check`. `src/mylc/graph/workflow.py` wires the graph: `classify`, then `docs`, `files` or `decline`, and the `docs` node loops back to itself until its answer names a source or the retry limit is reached. `default_workflow` fills in the real helpers: the structured-output router and the two agents you already have. `scripts/graph_demo.py` runs it and prints the node path.

    pytest tests/test_graph.py
    python scripts/graph_demo.py "How much is express shipping?"
    python scripts/graph_demo.py --diagram --history "What is the return window for tents?"

New this lesson:
- `src/mylc/graph/state.py` (the state and the routing decisions)
- `src/mylc/graph/workflow.py` (the graph: nodes, edges, a loop)
- `scripts/graph_demo.py` (run it, draw it, list its checkpoints)
- `tests/test_graph.py` (fast tests of the decisions, no network)

### Break it
Teacher note: One test at a time, only after the learner has run the code and told you what they saw. Ask what they expect first, then let them run it. You make each edit yourself and put everything back afterwards.
Try these one at a time, and put everything back after each one.

First, run with `--diagram` and compare the drawing with the code. Find the loop.

Second, ask something that belongs to nobody: `python scripts/graph_demo.py "What is the capital of France?"`. Which node answers, and how many model calls did the graph make compared with a supervisor?

Third, set `MAX_ATTEMPTS = 1` in `src/mylc/graph/state.py` and ask a documents question. Can the loop still run twice? Then put it back to 2. A loop that can run forever is a bug, so every loop needs a limit.

### Before you go on
You can now build both kinds of workflows: the model chooses the steps, or you do. The last stage is about shipping them, and it starts with showing results while the work is still going on.

Teacher note: Before you call ship_and_next, ask this one question and wait: "What is one step in your own agent's job that must ALWAYS happen in a fixed order, so it belongs in a graph and not in a prompt?" Use the answer to say, in one sentence, what the learner's agent can do now. Do not grade the answer.
