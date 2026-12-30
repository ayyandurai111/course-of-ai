# Lesson 3: The Agent Loop

Goal: Understand the loop at the heart of every agent: call the model, run the tool, call again.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. Never show a solution before the learner has felt the problem. Wrong answer: one hint and a different question; wrong again: give the answer kindly. 'Just tell me': tell them. The learner writes every fix; never create or edit their files.

## Problem

You ask your agent: "Find the Python files and tell me what the first one does." The model answers once: "I want to list the files." Then it stops. Nothing else happens, and the job needs several steps.

Teacher note (question): The model answers once and then stops. What would you make your program do?
Teacher note (hint): After the list comes back, who has to speak next?
Teacher note (answer): Run the requested tool, give the result back to the model, and call it again, until it asks for nothing more.

## Concept

An agent is built from three simple things. A model call sends text to the model and gets text back. A tool call is the model asking your program to run something, such as reading a file. A loop repeats some code until a condition is met.

The model never "keeps going" on its own. Each time it answers, it stops. The loop is just that: call, act, call again. If it does not ask for a tool, the job is done and you show the answer.

The model remembers nothing between calls. So on every step, the loop sends the whole conversation again. That list of messages is the only memory the agent has during a run.

If your program wants a second step, the program must call the model again. The flow: ask the model. If it asks for a tool, run the tool, add the result to the list of messages, and ask again. So on every step, the loop sends the whole conversation again: your goal, every tool request, and every result so far. Also stop when the step limit is reached.

### Go deeper (only if the learner asks)
It is also why long runs get slow and expensive: the list gets longer every step. You will deal with that in "Context Engineering".

**The matching ids.** Every tool request has an `id`, and every result goes back in a message with the role `tool` and the same `tool_call_id`. If you forget one, the API refuses the next call. This is one of the most common bugs in a first loop.

**Errors go back to the model.** When a tool fails, the loop does not crash. It sends the error text back as the result, and the text starts with `Error:`. This API has no special flag for errors, so the words tell the model what happened. Often the model reads the error and tries something else. A crash gives it no chance to recover.

One more thing: the model can ask for several tools in one answer. The loop goes through every request and adds one `tool` message for each.

Teacher note (question): The tool has run. What must the loop do with the result? A) Print it and stop B) Keep it in a variable the model cannot see C) Send only the result, without the history D) Add it to the messages and call the model again
Teacher note (hint): The model remembers nothing. Then ask instead: "On the next call, how would the model know what the tool returned?"
Teacher note (answer): D. The result joins the messages list and the whole list is sent again.

## Code

The fake model decides its next move from how long the message list is.

```python
def fake_model(messages):
    plan = ["list_files", "read_file", "DONE: helpers.py formats prices"]
    return plan[len(messages) // 2]

tools = {"list_files": lambda: "helpers.py, main.py",
         "read_file": lambda: "def price(cents): ..."}

messages = ["What does the first file do?"]
while True:
    reply = fake_model(messages)
    if reply.startswith("DONE"):
        break
    messages += [reply, tools[reply]()]
    print("ran", reply, "- messages:", len(messages))
print(reply)
```

Teacher note (expected output): show this only AFTER the learner predicted and ran it.
```text
ran list_files - messages: 3
ran read_file - messages: 5
DONE: helpers.py formats prices
```

Teacher note (question): How many times is the model called, and what is the last line?
Teacher note (hint): The final answer does not print a "ran" line.
Teacher note (answer): Three calls: two tool steps, then "DONE: helpers.py formats prices".

## Break

A developer starts an agent in the evening and goes home. It cannot find a file, so it tries again. And again. By morning it has called the model hundreds of times. Here the same thing happens (the 1000 is only there so your computer is safe).

Nothing in the code is broken. The loop simply had no way to stop. Her first change the next day was one line: a limit on the number of steps.

```python
def fake_model(messages):
    return "read_file"                 # keeps asking for a missing file

MAX_STEPS = 5
calls = 0
messages = ["Read nothing.txt"]
while calls < 1000:
    reply = fake_model(messages)
    calls += 1
    messages += [reply, "Error: no such file"]
print("model calls:", calls)
print("messages:", len(messages))
```

Output of the broken code:

```text
model calls: 1000
messages: 2001
```

Teacher note (question): The loop has no brake. Change or add 1 to 3 lines so it stops after MAX_STEPS calls.
Teacher note (hint): There is already a number in the code that nobody uses.
Teacher note (answer): Use `while calls < MAX_STEPS:`.

Teacher note (fix): private. The learner writes it; one way that works:
```fix
-while calls < 1000:
+while calls < MAX_STEPS:
```

Teacher note (output after the fix):
```text
model calls: 5
messages: 11
```

## Wrap

The model saying "I am done" is the normal way out, but you should not trust it alone. Next, in "Tool Design": how does the model choose between `list_files` and `read_file`, when it only has their short descriptions?

### Go deeper (only if the learner asks)
Real loops also stop when the step limit is reached, when a time or money limit is reached, when the user cancels, or when the agent keeps repeating the same tool call with the same input, which usually means it is stuck.

Start with a very low step limit and a visible printout of every step. It is much easier to raise a limit later than to explain a surprise bill.

**The stop check.** The loop ends when the answer has no tool requests in it (`tool_calls` is empty). The model decides when the job is done. (The answer also has a `finish_reason`. If it is `length`, the answer was cut off by `max_tokens`, and a real program should treat that case on its own.)

**The step limit.** `MAX_STEPS` is not optional. Without it, a confused agent can loop until your money runs out. The number 10 is not special. Pick a small number first and raise it only when real tasks need more.

The model sends the tool arguments as JSON text, so the loop turns them into a dictionary with `json.loads`. If the text is broken, send the model the error so it can try again. Some models first write a long private note to themselves, and that note uses part of `max_tokens` before the real answer starts. A small agent does not need it.

Teacher note (question): In one line: why does an agent need a step limit even if the model usually stops by itself?
Teacher note (hint): What happens on the night the model does not stop?
Teacher note (answer): A confused model can repeat forever; the limit is in code, so it always ends the run.
