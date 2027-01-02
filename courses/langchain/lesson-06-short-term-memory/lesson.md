# Lesson 6: Short-Term Memory

Goal: make your agent remember a conversation, using a checkpointer and a thread id.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. If they say "just tell me", tell them. Setup: the free NVIDIA key and packages from the Introduction lesson (`pip install langchain langchain-openai`, `NVIDIA_API_KEY` set). Never ask for the key.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Meena writes: "My name is Meena." The agent answers kindly. Then she asks "Do you remember my name?" and it says no. Same program, same window. Each call is a new run that starts with only the messages you send.

```python
def send(text):
    messages = []                      # a new, empty list on every turn
    messages.append(text)
    print("The model receives", len(messages), "message:", messages)

send("My name is Meena.")
send("What is my name?")
```

It prints:

```text
The model receives 1 message: ['My name is Meena.']
The model receives 1 message: ['What is my name?']
```

**Your guess:** How could the second turn still know her name? A) Keep the list of messages outside the turn and reuse it B) Ask her to type her name in every message C) Not sure

## Concept
Teacher note: CONCEPT first: teach the text below, link it to their guess, then ask one question. Question: "What does the agent need so that its next invoke call continues the same conversation?" Options: A) A bigger max_tokens value, so the model can hold the whole chat. B) A new agent object created fresh for every single message. C) A checkpointer, and the same thread_id in the config of every call. Right: C. Hint: two things are needed: somewhere to save, and a name for the conversation.

A **checkpointer** saves the agent's state (its messages) after every step. Each conversation is a **thread**, named by a `thread_id` in the config.

    thread "a": saved messages of Meena's chat
    thread "b": a separate, empty chat

The same `thread_id` continues a chat. A new one starts from nothing.

### Build it: an extra field in the state
The state holds messages. To keep one more value beside them, make a class and pass it as `state_schema`:

    from langchain.agents import AgentState
    from langgraph.checkpoint.memory import InMemorySaver

    class ShopState(AgentState):
        user_id: str

    agent = create_agent(model, state_schema=ShopState,
                         checkpointer=InMemorySaver())
    result = agent.invoke(
        {"messages": [{"role": "user", "content": "Hi"}],
         "user_id": "meena"},
        {"configurable": {"thread_id": "chat-1"}})
    print(result["user_id"])

The value comes back in the result and is saved with the thread.

### More detail (only if the learner asks)

Meet Meena, who owns Northwind Outfitters, a shop for camping gear. She chats with the agent from the Your First Agent lesson. She writes "My name is Meena and I own the shop." and the agent answers kindly. Her next message is "Which of my files is the longest?". The agent answers, but when she asks "Do you remember my name?", it says no. She is surprised: it is the same program, the same window. But in the Models and Messages lesson you saw why: every call stands alone. An agent does the same. Each `invoke` is a new run that starts with only the messages you send.

**Short-term memory** is the fix: the agent keeps the messages of a conversation, and the next call continues from them.

### Where the memory lives: state
A LangChain agent keeps its messages inside its **state**. The state is the data the agent carries from step to step: the list of messages, and anything else you add. Short-term memory is that state, saved between calls. It is "short-term" because it belongs to one conversation.

### The checkpointer
To save the state, you give the agent a **checkpointer**. It saves the state after every step (a model call, a tool run), so the conversation can be picked up again later. In code it is the `checkpointer` parameter of `create_agent`:

    agent = create_agent(model, tools=tools, checkpointer=InMemorySaver())

`InMemorySaver` comes from `langgraph.checkpoint.memory`. It keeps everything in the memory of your running program, so the conversations are gone when the program stops. That is fine for learning. For a real product you use a checkpointer that saves to a database, and the LangGraph documentation lists several. You change only that one line.

### The thread id: which conversation?
A checkpointer can hold many conversations, so each call must say which one. A conversation is called a **thread**, and you name it with a `thread_id` in the config, which is the second argument of `invoke` (and of `stream`):

    config = {"configurable": {"thread_id": "chat-1"}}
    agent.invoke({"messages": [...]}, config)

The same `thread_id` continues the same conversation. A new `thread_id` starts a new, empty one, and the threads never mix. Think of a thread like one email conversation: replies stay inside it. A real app often uses a user id, a session id or a ticket number as the thread id. If you set a checkpointer but forget the thread id, LangGraph cannot know which conversation to load, so expect an error that asks for it.

### Looking inside: get_state
`agent.get_state(config)` returns a snapshot of the saved state of one thread. Its `.values["messages"]` is the full list of messages. It is the best way to see what the agent remembers and how big it has become.

### The history keeps growing
Every turn adds messages, and tool calls add more. A long thread can grow bigger than the model's **context window** (the most text it can read at once), and then calls get slow, costly, or fail. The usual cures are to trim old messages, delete some, or summarize them. The Context Engineering lesson does this with middleware. You can also store extra fields in the state with `state_schema`, a class built on `AgentState`, for example a `user_id`.

### Also worth knowing
`InMemorySaver` loses everything when the program stops; a real product uses a checkpointer that saves to a database. `agent.get_state(config).values["messages"]` shows what one thread remembers. A long thread can outgrow the model's context window.

### From the course's full project
Experiments: take the checkpointer away and see what the agent knows. Type `/history` in the project's chat program to watch the saved messages grow, and notice that tool calls count too.

## Code
Teacher note: Show the code. Ask: "Which thread's call is sent the earlier message about her name, "a" or "b"?" Stop. Then they run it.

```python
import os
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langgraph.checkpoint.memory import InMemorySaver

model = ChatOpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
    model=os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    temperature=0)

agent = create_agent(model, checkpointer=InMemorySaver())

def ask(thread, text):
    config = {"configurable": {"thread_id": thread}}
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, config)
    return result["messages"][-1].text

ask("a", "My name is Meena.")
print("a:", ask("a", "What is my name?"))
print("b:", ask("b", "What is my name?"))
```

How to read it:

- `InMemorySaver()` is the place where conversations are saved while the program runs.
- `config` names the conversation with `thread_id`.
- `ask` sends only the new message; the checkpointer adds the saved ones before the model is called.
- The same question is asked on two different threads.
- `.text` is the words of a message, as a plain string. `.content` can be a list of blocks with some providers, so `.text` is the safer one to print.

One example run (your wording may differ):

```text
a: Your name is Meena.
b: I don't know your name.
```

## Wrap
Teacher note: Ask: "Why does the same thread_id matter?" One line from them. Then this teaser: "The next lesson keeps facts about a person across different conversations."
