# Lesson 21: Testing

Goal: test your agent without a real model, and score it on a set of questions.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

On Monday you improve the prompt for tent questions. On Friday a customer finds that shipping questions broke. Nobody noticed, because nobody checked. A real model's answers change from run to run, and every call costs time.

```python
import random

answer = random.choice(["60 days", "Two months", "You have 60 days."])
print(answer == "60 days" or "not equal today")
```

It prints:

```text
not equal today
```

**Your guess:** How would you test an agent quickly, for free and with the same result every time?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "Which tests should run on every file save, and why?" Options: A) Unit tests with a fake model: they are fast, free and repeatable. B) Integration tests, because they are the most realistic ones. C) Evals with a judge model, because they are the most thorough. D) None of them, because agent behavior cannot be tested. Right: A. Hint: which tests are fast, free and give the same result each time?

Unit tests use a fake model that returns answers you wrote. Integration tests use the real model and are kept apart. Evals score a dataset of questions: the answer, and the trajectory (which tools were called).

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
Teacher note: Show the code. Ask: "Will the two assert lines pass, and what will be printed?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langgraph.checkpoint.memory import InMemorySaver

model = GenericFakeChatModel(messages=iter([AIMessage("first"), AIMessage("second")]))
agent = create_agent(model, checkpointer=InMemorySaver())
config = {"configurable": {"thread_id": "test"}}

def ask(text):
    return agent.invoke({"messages": [{"role": "user", "content": text}]}, config)["messages"]

assert ask("one")[-1].text == "first"
assert len(ask("two")) == 4
print("all tests passed")
```

Expected:

```text
all tests passed
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: "at least these tools" is a question about sets. Do not show the answer below until they have tried twice.

The test should check that the agent searched. It demands exactly one call, so a good run with an extra call fails.

```python
expected = ["search_docs"]
called = ["search_docs", "read_file"]      # it searched, then looked closer

passed = called == expected
print("PASS" if passed else "FAIL")
```

It prints:

```text
FAIL
```

Answer (for the teacher):

```python
passed = set(expected) <= set(called)
```

With the fix it prints:

```text
PASS
```

## Wrap
Teacher note: Ask: "Why should unit tests use a fake model?" One line from them. Then this teaser: "The next lesson shows how to look inside a run when something goes wrong."
