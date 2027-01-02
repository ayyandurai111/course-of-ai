# Lesson 21: Testing

Goal: test your agent without a real model, and score it on a set of questions.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. End it with the ONE understanding question and WAIT for the learner's own answer. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

On Monday you improve the prompt for tent questions. On Friday a customer finds that shipping questions broke. Nobody noticed, because nobody checked. A real model's answers change from run to run, and every call costs time.

```python
answer = "Two months"        # today's wording; another run may differ
print(answer == "60 days" or "not equal today")
```

It prints:

```text
not equal today
```

**Your guess:** How would you test an agent so a change that breaks it is noticed? A) Read a few answers by eye now and then B) Write checks in code that run again after every change C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "A real model words its answer differently each run. What is a steady thing to check?" Options: A) The exact sentence. B) Which tools the agent called. C) The number of words. Right: B. Hint: the words change, but what must the agent do?

A test is code that checks the agent for you. A real model's words change from run to run, so do not compare whole sentences. Check the **trajectory** (which tools were called) and the important facts in the answer.

    question -> run the agent -> collect tool names -> assert -> PASS or crash

Example: `assert "search_docs" in called`. These **integration tests** use the real model. **Unit tests** check your own code with scripted replies, so they are fast and repeatable. **Evals** score many questions.

### Build it: unit test, marker and eval
A unit test in `test_agent.py`:

    from langchain.messages import AIMessage
    from langchain_core.language_models.fake_chat_models import (
        GenericFakeChatModel)

    def test_reply():
        fake = GenericFakeChatModel(messages=iter([AIMessage("60 days")]))
        result = create_agent(fake).invoke(
            {"messages": [{"role": "user", "content": "Tent?"}]})
        assert result["messages"][-1].text == "60 days"

Put `@pytest.mark.integration` above real-model tests. This `pytest.ini` skips them, and `pytest -m integration` runs them:

    [pytest]
    markers = integration: uses the real model
    addopts = -m "not integration"

An eval is a loop over cases. With `agentevals`:

    from agentevals.trajectory.match import (
        create_trajectory_match_evaluator as make)
    match = make(trajectory_match_mode="superset",
                 tool_args_match_mode="ignore")
    want = [AIMessage("", tool_calls=[
        {"name": "search_docs", "args": {}, "id": "1"}])]
    for q in ["Tent return window?", "Can I return a tent?"]:
        got = agent.invoke({"messages": [{"role": "user", "content": q}]})
        print(q, match(outputs=got["messages"], reference_outputs=want)["score"])

Without `"ignore"`, the arguments must match exactly.

### More detail (only if the learner asks)

On Monday you improve the prompt so that tent questions work better. On Friday a customer finds that shipping questions broke. Nobody noticed, because nobody checked. An agent is hard to test: the model's answers change from run to run, a real call costs time and money, and "correct" is often a matter of degree. The LangChain docs describe layers of testing, from fast and exact to slow and realistic.

### Layer 1: unit tests with a fake model
**Unit tests** check small, exact pieces, quickly and for free. You already have many: the file tools, the fence, BM25, rank fusion, the routing decisions. For the agent itself, you replace the real model with a **fake chat model** that returns answers you wrote. LangChain Core has one: `GenericFakeChatModel` (from `langchain_core.language_models.fake_chat_models`). You give it an iterator of messages, and it returns one for each call:

    model = GenericFakeChatModel(messages=iter([AIMessage(content="first"), AIMessage(content="second")]))

Then you build the agent with that model, and add `InMemorySaver` as the checkpointer to test several turns of one conversation. This tests everything around the model: memory, threads, state. A plain fake model does not call tools by itself, so test your tools directly (as in the Tools lesson) and use the later layers to check which tool the real model chooses.

### Layer 2: integration tests
**Integration tests** use the real model and real services, to check that the parts work together, the key is valid and the speed is acceptable. They are slow, they cost something, and they can be flaky, because the model is not deterministic. So keep them **separate** from unit tests. We use a marker called `integration`, and a `pytest.ini` that skips them by default. Skip them when there is no key, use a small cheap model, and assert on the idea ("the answer mentions 60"), not on exact wording.

### Layer 3: evaluations (evals)
An **eval** runs the agent on a **dataset** of questions and scores the results. You do not ask "is it identical?" but "is it good enough, and is it better than last week?". Each case holds a question and what you expect. We score two things:

- **The answer:** does it contain the facts it must (for example "60" for the tent window)?
- **The trajectory:** which tools did the agent call? The trajectory is the sequence of messages, including the tool calls.

There are four standard ways to compare a trajectory with the expected one (they have the same names in the `agentevals` library):

| Mode | The agent passes if it calls |
| --- | --- |
| `strict` | Exactly the expected tools, in the same order |
| `unordered` | Exactly the expected tools, in any order |
| `superset` | At least the expected tools (extra calls are fine) |
| `subset` | Only tools from the expected list (fewer is fine) |

Use `superset` for "it must search", and `strict` with no tools for "it must not search for simple maths".

### Libraries and services
The `agentevals` package (`pip install agentevals`) has these checks ready: `create_trajectory_match_evaluator(trajectory_match_mode=...)` for matching, and `create_trajectory_llm_as_judge(...)`, where another model judges the whole trajectory against a prompt. LangSmith can run evals at scale and track results over time. The course's project code has a small version written by hand, so you can see what is inside.

### Good habits
Keep the expected answers checkable. Run the evals several times when they matter, because one failure may be luck. Do not tune your prompt on the very questions you report. And every real failure you find becomes a new case in the dataset, so it can never come back unnoticed.

### Also worth knowing
The four trajectory modes are `strict`, `unordered`, `superset` and `subset`, with the same names in the `agentevals` library. A plain fake model does not choose tools by itself, so test tools directly. Run evals several times, do not tune on the questions you report, and turn every real failure into a new case.

### From the course's full project
Experiments: run the same evals twice. This is why one run proves little. For a failing case, read the saved answer. Is the agent wrong, or is the check too strict?

## Code
Teacher note: Show the code. Ask: "What makes this test fail: different wording, or a missing tool call?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.tools import tool

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
@tool
def search_docs(query: str) -> str:
    """Search the shop documents."""
    return "Tents can be returned within 60 days."

agent = create_agent(model, tools=[search_docs],
                     system_prompt="Always search the documents before you answer.")
question = {"messages": [{"role": "user", "content": "Tent return window?"}]}
messages = agent.invoke(question)["messages"]

called = [c["name"] for m in messages if m.type == "ai" for c in m.tool_calls]
assert "search_docs" in called, called
assert "60" in messages[-1].text, messages[-1].text
print("test passed:", called)
```

How to read it:

- The agent runs once on the real model.
- `called` collects the tool names the model asked for.
- The first `assert` checks the path, the second the fact.
- A failing `assert` stops the program and shows the value.

One example run (your wording may differ):

```text
test passed: ['search_docs']
```

## Wrap
Teacher note: Ask: "Why should the test check the tools called and not the exact words?" One line from them. Then this teaser: "The next lesson shows how to look inside a run when something goes wrong."
