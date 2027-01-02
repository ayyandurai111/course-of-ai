# Lesson 10: Agentic RAG

Goal: turn search into a tool, so your agent decides when to search, what to search for, and whether to search again.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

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

**Your guess:** Who should decide when to search, and what to search for? A) The program, one fixed search before every question B) The model, which asks for a search when it needs one C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "What does response_format="content_and_artifact" let a tool do?" Options: A) Run the tool twice and compare the two results. B) Hide the tool from the model but keep it callable. C) Send text to the model while keeping raw documents for your own code. Right: C. Hint: one part of the result is for the model, the other stays with you.

In **agentic RAG**, search is a tool. The agent decides whether to search, writes the query and may search again. With `response_format="content_and_artifact"` the tool returns two things: **content**, the text the model reads, and **artifact**, data only your program sees.

    model -> search_docs(query) -> content (to the model)
                                -> artifact (stays in your program)

### Build it: the factory function
Here is `make_search_tool`. The outer function holds the store, and the tool inside can use it:

    def make_search_tool(store):
        @tool(response_format="content_and_artifact")
        def search_docs(query: str):
            """Search the shop documents for one topic."""
            docs = store.similarity_search(query, k=3)
            text = "\n".join(
                f"{d.metadata['source']}: {d.page_content}" for d in docs)
            return text, docs
        return search_docs

Use it with `tools=[make_search_tool(store)]`. Each document needs a `source` in its metadata, or you get a `KeyError`.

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
Teacher note: Show the code. Ask: "Who writes the search words, and can there be more than one search?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain.tools import tool

DOCS = {"return": "returns.md: tents can be returned within 60 days.",
        "shipping": "shipping.md: express shipping costs $12."}

@tool(response_format="content_and_artifact")
def search_docs(query: str):
    """Search the shop documents for one topic. You may search again with other words."""
    found = [text for key, text in DOCS.items() if key in query.lower()]
    return "\n".join(found) or "nothing found", found

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)
agent = create_agent(model, tools=[search_docs],
                     system_prompt="Search the documents before you answer. One topic per search.")
result = agent.invoke({"messages": [{"role": "user", "content": "Tent return and shipping price?"}]},
                      config={"recursion_limit": 12})
for m in result["messages"]:
    if m.type == "tool":
        print("searched, got", len(m.artifact), "passage:", m.text)
```

How to read it:

- `DOCS` is a tiny document set; a real project searches a vector store here.
- The tool returns a pair: text for the model and the list of passages for your program.
- The agent decides how often to call `search_docs` and with which words.
- The loop reads each tool message and counts its `artifact`.

One example run (the model may search once, twice or with other words):

```text
searched, got 1 passage: returns.md: tents can be returned within 60 days.
searched, got 1 passage: shipping.md: express shipping costs $12.
```

## Wrap
Teacher note: Ask: "Why keep the raw passages outside the model's text?" One line from them. Then this teaser: "The next lesson runs your own code around every model call and tool call."
