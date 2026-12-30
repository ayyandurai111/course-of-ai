# Lesson 17: Multi-Agent

Goal: split a job between specialist agents, with a supervisor that calls them like tools, or a router that picks one.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Your agent has tools for files, documents, memory and notes. Each new tool makes the choice harder for the model, and one long prompt has to explain everything.

```python
tools = ["read_file", "search_docs", "remember", "add_note", "delete_file"]

print("one prompt must explain", len(tools), "tools")
```

It prints:

```text
one prompt must explain 5 tools
```

**Your guess:** How would you split this up?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "In the subagents pattern, what does the supervisor see of a subagent's work?" Options: A) Only the subagent's final message, so its result must be in that message. B) Every message and tool call that the subagent made. C) Nothing at all, because subagents run in secret. D) Only the subagent's system prompt and its tool list. Right: A. Hint: think about what the wrapper function returns.

Give each job to a specialist agent with its own prompt and tools. With subagents, a supervisor calls each specialist as a tool and sees only its final message. With a router, one cheap step picks a specialist.

### More detail (only if the learner asks)

Our agent now has tools for files, for documents, for memory and for notes. Each new tool makes the choice harder for the model, and one long prompt has to explain everything. A different design gives each job to a **specialist agent** with its own short prompt and only its own tools. Then something has to decide who does what. The LangChain docs describe five patterns:

| Pattern | The idea |
| --- | --- |
| **Subagents** | A main agent (the supervisor) calls specialists as tools. All routing passes through the main agent |
| **Handoffs** | Agents pass control to each other through tool calls. The behavior depends on the state, so it suits a conversation that moves through stages |
| **Skills** | One agent loads specialized prompts and knowledge on demand |
| **Router** | A routing step picks a specialist, or several in parallel, and the results are combined |
| **Custom workflow** | You draw the steps yourself with LangGraph (the next lessons) |

The docs also compare the cost. For a simple one-shot request, handoffs, skills and a router need about three model calls, and subagents need four, because every result flows back through the main agent. In return the supervisor keeps central control, and each subagent sees only what it needs. We build the two patterns you can see most clearly: subagents and router.

### Pattern 1: a subagent is an agent wrapped as a tool
You build a normal agent with `create_agent`, then wrap it in a function decorated with `@tool`. The decorator takes the tool name and a description:

    @tool("ask_docs_agent", description="Ask the documents specialist ...")
    def ask(question: str) -> str:
        result = subagent.invoke({"messages": [...]})
        return the last message of result

The supervisor is another `create_agent` whose `tools` are these wrappers. It decides which specialist to call and with what question, may call several in one turn, and combines the answers. These are the points to know, and all of them come from the docs:

- **Name and description steer the routing.** The supervisor picks a subagent only from them, so write them as carefully as a prompt.
- **The subagent sees only the question you send.** It does not see the main conversation. This isolates its context, but the supervisor must write complete questions.
- **The supervisor sees only the subagent's final message.** All the subagent's searches and tool calls stay hidden. A common mistake is a subagent that does the work but forgets to put the result in its final answer.
- **Calls are synchronous by default.** The supervisor waits for each subagent.
- **One tool per agent, or one dispatch tool.** A tool for each subagent gives you the most control over inputs and outputs. A single tool that takes the subagent's name as an argument is shorter when you have many. We use one tool per agent.

### Pattern 2: a router
A router has no loop. One cheap step classifies the question, and then the chosen specialist answers. We do the classification with structured output from the Structured Output lesson: a `Route` class with a `Literal` field, and `model.with_structured_output(Route)`. It makes fewer model calls than a supervisor and is easy to understand, but the specialists never talk to each other and a question about two topics needs extra work.

### Choosing
Use **one agent** while the tools are few and the prompt is short. Use a **router** when questions fall into clear groups. Use a **supervisor** when one question may need several specialists. Use **handoffs** when the conversation passes through stages. Every extra agent adds model calls, cost and things that can break, so split only when it helps. Limits (the Guardrails lesson) and tracing (the Tracing lesson) matter more with several agents.

### Also worth knowing
The LangChain docs describe subagents, handoffs, skills, routers and custom workflows. The subagent sees only the question you send, so it must be complete. Name and description steer the routing. A router can be `model.with_structured_output(Route)` with a `Literal` field. Every extra agent adds calls and cost, so split only when it helps.

### From the course's full project
Experiments: ask a two-part question and a one-part question. Does it call exactly the ones it needs? Then make one tool description vague. This is how much the description steers the routing.

## Code
Teacher note: Show the code. Ask: "What will the supervisor's tool result say?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

docs_agent = create_agent(FakeModel(messages=iter([AIMessage("Returns: 60 days.")])))

@tool("ask_docs_agent", description="Ask the documents specialist a full question.")
def ask_docs(question: str) -> str:
    result = docs_agent.invoke({"messages": [{"role": "user", "content": question}]})
    return result["messages"][-1].text

supervisor = create_agent(FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "ask_docs_agent",
                               "args": {"question": "What is the tent return window?"}, "id": "1"}]),
    AIMessage("You have 60 days.")])), tools=[ask_docs])
result = supervisor.invoke({"messages": [{"role": "user", "content": "Tent returns?"}]})
print("supervisor sees:", result["messages"][-2].text)
```

Expected:

```text
supervisor sees: Returns: 60 days.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: which message in the list is the answer? Do not show the answer below until they have tried twice.

The specialist does its work, but the supervisor gets the question back instead of the answer.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

docs_agent = create_agent(FakeModel(messages=iter([AIMessage("Returns: 60 days.")])))

@tool("ask_docs_agent", description="Ask the documents specialist a full question.")
def ask_docs(question: str) -> str:
    result = docs_agent.invoke({"messages": [{"role": "user", "content": question}]})
    return result["messages"][0].text

supervisor = create_agent(FakeModel(messages=iter([
    AIMessage("", tool_calls=[{"name": "ask_docs_agent",
                               "args": {"question": "What is the tent return window?"}, "id": "1"}]),
    AIMessage("You have 60 days.")])), tools=[ask_docs])
result = supervisor.invoke({"messages": [{"role": "user", "content": "Tent returns?"}]})
print("supervisor sees:", result["messages"][-2].text)
```

It prints:

```text
supervisor sees: What is the tent return window?
```

Answer (for the teacher):

```python
return result["messages"][-1].text
```

With the fix it prints:

```text
supervisor sees: Returns: 60 days.
```

## Wrap
Teacher note: Ask: "Why must the specialist's result be in its final message?" One line from them. Then this teaser: "The next lesson hands a long job to an agent that plans for itself."
