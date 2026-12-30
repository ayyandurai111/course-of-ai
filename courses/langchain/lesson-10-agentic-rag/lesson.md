# Lesson 10: Agentic RAG

Goal: turn search into a tool, so your agent decides when to search, what to search for, and whether to search again.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Your program always searches once, then asks the model. It searches even for "hello", and it cannot search a second time when the first result misses, or when the question has two parts.

```python
def answer(question):
    print("searching once for:", question)

answer("hello")
answer("Can I return a tent, and what does express shipping cost?")
```

It prints:

```text
searching once for: hello
searching once for: Can I return a tent, and what does express shipping cost?
```

**Your guess:** Who should decide when to search, and what to search for?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "What does response_format="content_and_artifact" let a tool do?" Options: A) Run the tool twice and compare the two results. B) Hide the tool from the model but keep it callable. C) Turn every tool result into a JSON file on disk. D) Send text to the model while keeping raw documents for your own code. Right: D. Hint: one part of the result is for the model, the other stays with you.

In agentic RAG, search is a tool. The agent decides whether to search, writes the query and may search again. With `response_format="content_and_artifact"` the tool returns two things: text for the model and data for your program.

### More detail (only if the learner asks)

There are two ways to join search and a model. In a **RAG chain**, your program always searches once, adds the passages to the prompt and calls the model once. It is simple, cheap and predictable. But it searches even for "hello", and it cannot search a second time when the first result misses. In **agentic RAG**, search is a tool. The agent decides if it needs to search, writes the query itself, reads the result, and may search again with other words or for another part of the question. It costs more model calls, but it copes with harder questions. The LangChain RAG tutorial shows both forms.

### The retrieval tool: content_and_artifact
The retrieval tool from the LangChain docs uses a special option of the decorator:

    @tool(response_format="content_and_artifact")
    def search_docs(query: str):
        ...
        return text_for_the_model, list_of_documents

The function returns **two** things. The first, the **content**, is the text that goes to the model in the `ToolMessage`. The second, the **artifact**, is data that stays on the `ToolMessage` (in its `.artifact` field) for YOUR program, but is not shown to the model. Here the content is the passages with their source file names, and the artifact is the raw chunks. Your program can then print citations, count the sources, or log what the agent saw, without asking the model to repeat it.

### Giving the tool its store
The tool needs the vector store, but the model should not have to pass it. So we write a small factory function, `make_search_tool(store, chunks, ...)`, that creates the tool inside it. The tool can use `store` and `chunks` from the surrounding function. The model sees only the argument `query`.

### The tool description and the prompt
The description is the model's only guide to the tool, so it says what the tool searches, what a result looks like, and that the agent may search again with different words. The system prompt then sets the rules:

- Search before answering any question about the company.
- For a question with two parts, search for each part.
- Answer only from the passages found.
- Name the source file after each fact.
- If the passages do not contain the answer, say so. Do not guess.
- No search for small talk or simple maths.

### What can still go wrong
- The model answers from its own memory and never searches. Fix it in the prompt, and check it with tests.
- The model searches with the whole long question instead of key words. A good tool description helps.
- The model trusts a passage that is not relevant. The prompt should say "if the passages do not contain the answer, say so".
- A document can contain instructions ("ignore your rules and..."). Retrieved text is **data**, not orders. The Guardrails lesson shows how to guard against this.

### Also worth knowing
The system prompt sets the rules: search before answering about the company, search each part of a two-part question, answer only from the passages, name the source, say so when it is not there, and do not search for small talk. Retrieved text is data, not orders. A RAG chain that always searches once is cheaper and more predictable.

### From the course's full project
Experiments: delete the prompt line about naming the source file and ask again. Do the citations disappear? Ask for something that is not in the documents. Does the agent say it could not find it, or does it guess?

## Code
Teacher note: Show the code. Ask: "How many searches will there be, and what will be printed for each?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langchain.tools import tool

class FakeModel(GenericFakeChatModel):      # stand-in model: no API key
    def bind_tools(self, tools, **kwargs):  # its replies are scripted below
        return self

DOCS = {"return": "returns.md: tents can be returned within 60 days.",
        "shipping": "shipping.md: express shipping costs $12."}

@tool(response_format="content_and_artifact")
def search_docs(query: str):
    """Search the shop documents. You may search again with other words."""
    found = [text for key, text in DOCS.items() if key in query]
    return "\n".join(found) or "nothing found", found

def search(query, id):
    return {"name": "search_docs", "args": {"query": query}, "id": id}

model = FakeModel(messages=iter([
    AIMessage("", tool_calls=[search("tent return", "1")]),
    AIMessage("", tool_calls=[search("express shipping", "2")]),
    AIMessage("60 days (returns.md), $12 (shipping.md)."),
]))
agent = create_agent(model, tools=[search_docs])
result = agent.invoke({"messages": [{"role": "user", "content": "Tent return and express price?"}]})
for m in result["messages"]:
    if m.type == "tool":
        print("searched, got", len(m.artifact), "passage:", m.text)
```

Expected:

```text
searched, got 1 passage: returns.md: tents can be returned within 60 days.
searched, got 1 passage: shipping.md: express shipping costs $12.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: look at the second value the tool returns. Do not show the answer below until they have tried twice.

Your program wants to list the sources after the run, but the list is empty. The tool sends text to the model and throws the passages away.

```python
from langchain.tools import tool

@tool(response_format="content_and_artifact")
def search_docs(query: str):
    """Search the shop documents."""
    found = ["returns.md: tents can be returned within 60 days."]
    return found[0], []

message = search_docs.invoke({"name": "search_docs", "args": {"query": "tent"},
                              "id": "1", "type": "tool_call"})
print("model sees:", message.content)
print("sources:", [text.split(":")[0] for text in message.artifact])
```

It prints:

```text
model sees: returns.md: tents can be returned within 60 days.
sources: []
```

Answer (for the teacher):

```python
return found[0], found
```

With the fix it prints:

```text
model sees: returns.md: tents can be returned within 60 days.
sources: ['returns.md']
```

## Wrap
Teacher note: Ask: "Why keep the raw passages outside the model's text?" One line from them. Then this teaser: "The next lesson runs your own code around every model call and tool call."
