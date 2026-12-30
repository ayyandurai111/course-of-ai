# Lesson 6: Short-Term Memory

Goal: make your agent remember a conversation, using a checkpointer and a thread id.

Format: question-led

Teacher note: About 12 minutes. One question per message, then stop. The learner writes the code; never create or edit their files. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. If they say "just tell me", tell them. Setup, if needed: `pip install langchain`. No API key is needed: a fake chat model stands in for a real one and its replies are scripted.

## Problem
Teacher note: PROBLEM. Tell the story, show the plain Python, ask them to guess what you ask below. Do not name the solution.

Meena writes: "My name is Meena." The agent answers kindly. Then she asks "Do you remember my name?" and it says no. Same program, same window. Each invoke is a new run that starts with only the messages you send.

```python
def agent(messages):
    return "I remember" if len(messages) > 1 else "I don't know"

print(agent(["My name is Meena."]))
print(agent(["What is my name?"]))
```

It prints:

```text
I don't know
I don't know
```

**Your guess:** Where would you keep the earlier messages, and how would you find the right conversation again?

## Concept
Teacher note: Ask this one question after linking the concept to their guess. CONCEPT first, briefly. Question: "What does the agent need so that its next invoke call continues the same conversation?" Options: A) A bigger max_tokens value, so the model can hold the whole chat. B) A new agent object created fresh for every single message. C) A longer system prompt that repeats all the earlier messages. D) A checkpointer, and the same thread_id in the config of every call. Right: D. Hint: two things are needed: somewhere to save, and a name for the conversation.

A checkpointer saves the agent's state (its messages) after every step. Each conversation is a thread, named by a `thread_id` in the config.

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
Teacher note: Show the code. Ask: "Will thread "b" know the name that was told in thread "a"?" Stop. Then they run it.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.outputs import ChatGeneration, ChatResult
from langchain.messages import AIMessage
from langchain.agents import create_agent
from langgraph.checkpoint.memory import InMemorySaver

class NameModel(GenericFakeChatModel):     # stand-in model: it only knows what you send
    def _generate(self, messages, *args, **kwargs):
        names = [m.text[11:].strip(".") for m in messages if m.text.startswith("My name is ")]
        text = f"Your name is {names[0]}." if names else "I don't know your name."
        return ChatResult(generations=[ChatGeneration(message=AIMessage(text))])

agent = create_agent(NameModel(messages=iter([])), checkpointer=InMemorySaver())

def ask(thread, text):
    config = {"configurable": {"thread_id": thread}}
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, config)
    return result["messages"][-1].text

ask("a", "My name is Meena.")
print("a:", ask("a", "What is my name?"))
print("b:", ask("b", "What is my name?"))
```

Expected:

```text
a: Your name is Meena.
b: I don't know your name.
```

## Break
Teacher note: The learner writes 1 to 3 lines that fix it. Hint if stuck: print the thread id of the two calls. Do not show the answer below until they have tried twice.

There is a checkpointer, but the agent still forgets. A helper builds the config and picks a new thread id on every call.

```python
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.outputs import ChatGeneration, ChatResult
from langchain.messages import AIMessage
from itertools import count
from langchain.agents import create_agent
from langgraph.checkpoint.memory import InMemorySaver

class NameModel(GenericFakeChatModel):     # stand-in model: it only knows what you send
    def _generate(self, messages, *args, **kwargs):
        names = [m.text[11:].strip(".") for m in messages if m.text.startswith("My name is ")]
        text = f"Your name is {names[0]}." if names else "I don't know your name."
        return ChatResult(generations=[ChatGeneration(message=AIMessage(text))])

agent = create_agent(NameModel(messages=iter([])), checkpointer=InMemorySaver())
numbers = count()

def config_for(user):
    return {"configurable": {"thread_id": f"{user}-{next(numbers)}"}}

def ask(user, text):
    result = agent.invoke({"messages": [{"role": "user", "content": text}]}, config_for(user))
    return result["messages"][-1].text

ask("meena", "My name is Meena.")
print(ask("meena", "What is my name?"))
```

It prints:

```text
I don't know your name.
```

Answer (for the teacher):

```python
return {"configurable": {"thread_id": user}}
```

With the fix it prints:

```text
Your name is Meena.
```

## Wrap
Teacher note: Ask: "Why does the same thread_id matter?" One line from them. Then this teaser: "The next lesson keeps facts about a person across different conversations."
