# test_agent_fake.py: test the agent WITHOUT a real model. A fake chat model gives back the answers you list,
# one for each call, and InMemorySaver lets us test several turns. No network, no model and no key are needed.
from langchain.messages import AIMessage
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel

from mylc.agent import build_agent
from mylc.memory.short_term import make_checkpointer, thread_config


def fake_agent(*answers):
    model = GenericFakeChatModel(messages=iter([AIMessage(content=a) for a in answers]))
    return build_agent(model=model, tools=[], checkpointer=make_checkpointer())


def say(agent, thread, text):
    return agent.invoke({"messages": [{"role": "user", "content": text}]}, thread_config(thread))


def test_the_agent_returns_what_the_model_says():
    result = say(fake_agent("Hello Ravi"), "t", "I am Ravi")
    assert result["messages"][-1].content == "Hello Ravi"


def test_the_same_thread_keeps_the_conversation():
    agent = fake_agent("Hello Ravi", "Your name is Ravi")
    say(agent, "t", "I am Ravi")
    result = say(agent, "t", "Who am I?")
    assert len(result["messages"]) == 4  # two questions and two answers
    assert result["messages"][-1].content == "Your name is Ravi"


def test_a_new_thread_starts_empty():
    agent = fake_agent("one", "two")
    say(agent, "a", "first")
    assert len(say(agent, "b", "second")["messages"]) == 2
