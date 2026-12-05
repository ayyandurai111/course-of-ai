"""chat.py: talk to the model four ways. Try: python scripts/chat.py   (or add --temp 0 / --max-tokens 5)"""
import argparse

from langchain.messages import AIMessage, HumanMessage, SystemMessage

from mylc.models import get_model

parser = argparse.ArgumentParser()
parser.add_argument("--temp", type=float, default=0.2, help="temperature: 0 is steady, 1 is more varied")
parser.add_argument("--max-tokens", type=int, default=512, help="the longest answer, in tokens")
args = parser.parse_args()

model = get_model(temperature=args.temp, max_tokens=args.max_tokens)

# 1. invoke: send messages, get ONE AIMessage back.
print("== 1. invoke ==")
messages = [
    SystemMessage("You are a friendly teacher. Answer in two short sentences."),
    HumanMessage("What is an AI agent?"),
]
reply = model.invoke(messages)
print(reply.content)
print("tokens:", reply.usage_metadata)  # input_tokens, output_tokens, total_tokens (None if the provider sent none)
print("finish_reason:", reply.response_metadata.get("finish_reason"))  # "length" means it was cut off

# 2. stream: the same call, but the answer arrives in small pieces.
print("\n== 2. stream ==")
for chunk in model.stream("Name three things a coding agent might do, in one line."):
    print(chunk.content, end="", flush=True)
print()

# 3. batch: many separate questions at once. The answers come back in the same order.
print("\n== 3. batch ==")
questions = ["What is a token?", "What is a tool call?", "What is a system prompt?"]
answers = model.batch(
    [[SystemMessage("Answer in one short sentence."), HumanMessage(q)] for q in questions],
    config={"max_concurrency": 2},  # at most 2 calls at the same moment
)
for q, a in zip(questions, answers):
    print(f"Q: {q}\nA: {a.content}\n")

# 4. No memory: every call is separate. To "remember", YOU send the earlier messages again.
print("== 4. no memory ==")
first = model.invoke("My name is Ravi. Please remember it.")
print("Call 1:", first.content)
second = model.invoke("What is my name?")  # a brand new call: it has not seen call 1
print("Call 2 (alone):", second.content)
history = [
    HumanMessage("My name is Ravi. Please remember it."),
    AIMessage(first.content),
    HumanMessage("What is my name?"),
]
third = model.invoke(history)  # now the earlier messages are inside the call
print("Call 2 (with history):", third.content)
