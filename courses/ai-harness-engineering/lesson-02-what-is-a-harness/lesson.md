# Lesson 2: What Is a Harness?

Goal: See that an AI agent is a model plus everything built around it, and feel that idea by doing the harness's job.

Teacher note (flow: five stages): The learner does the thinking; aim for about 12 minutes. One stage per message and ONE question, then STOP. The first guess is optional ('not sure' is fine). After that, teach before you ask. Stuck or 'I don't know': explain, then ask something smaller; after one retry give the answer and why. 'Just tell me': tell them. Never create or edit their files.

## Problem

Two AI assistants use the same model. You ask both to fix the failing tests in your project. The first says the bug is in `utils.py`, in a function called `parse_date`, and gives a neat fix. But your project has no `utils.py`. The second lists your files, reads the error, changes one line, runs the tests, and tells you they pass.

Teacher note (question): Why do you think the first assistant talked about a file you do not have? A) It never looked at your project B) It was in a hurry C) Not sure
Teacher note (hint): Do not hint or retry. Any choice, or 'not sure', is fine: go on to the idea.
Teacher note (answer): Your real files: something has to look at them and put them in front of the model.

## Concept

A language model reads text and writes text. That is all it does. It has no memory between calls. It cannot see your files. It cannot run anything. It can ask for an action, such as "read this file", but something else has to do the action.

That "something else" is the harness. **Agent = model + harness**

The model thinks. The harness does everything else, and in a real agent most of the code is harness code. A harness has six parts.

**The call your harness makes.** The two assistants used the same model, so here is how a program talks to that model. The Code part uses exactly these pieces.

1. Make a client. The `OpenAI` class sends requests over the internet. `base_url` is the server it sends them to. Here that is NVIDIA's, which accepts the same request format.
2. Read the key with `os.environ["NVIDIA_API_KEY"]`. `os.environ` holds your terminal's environment variables, so the key is never written in the code.
3. Send a model name and a list of messages.

In code:

    client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                    api_key=os.environ["NVIDIA_API_KEY"])
    reply = client.chat.completions.create(
        model="nvidia/nemotron-3.5-lightning-30b-a3b",
        messages=[{"role": "user", "content": "Say hello."}],
        max_tokens=1000)
    print(reply.choices[0].message.content)

Each message has a `role` and a `content`. `system` is your standing instructions. `user` is the person. `assistant` is the model's earlier answers. `tool` is the result of an action (next lesson).

`max_tokens` caps the answer length. A token is a small piece of text. `extra_body` adds fields that only this server knows. The course uses it to switch off the model's long "thinking" text:

    extra_body={"chat_template_kwargs": {"enable_thinking": False}}

What comes back: `reply.choices` is a list of answers. `choices[0].message` is the first one, and `.content` is its text. In the sample, `**extra` means "pass any other named settings on to the call".

What goes wrong: `KeyError: 'NVIDIA_API_KEY'` means the variable is not set in this terminal. `openai.AuthenticationError` means the key is wrong. `openai.NotFoundError` usually means the model name is no longer offered.

### Go deeper (only if the learner asks)
**Agent = model + harness**

The model thinks.

1. The agent loop keeps calling the model until the job is done.
2. Tools are the actions the model may ask for.
3. Context is what the model sees on each call. Someone must choose it.
4. Memory is what survives between calls and between sessions.
5. Rules and safety say what the agent may do, and where.
6. Testing tells you if the agent works, and why it fails when it does not.

Teacher note (question): When an agent says "I read main.py", who really opened the file? A) The model B) The operating system on its own C) The harness, the program around the model D) Nobody, models can see files
Teacher note (hint): The model can only ask. Then ask instead: "If you paste a file into a chat, who opened it?"
Teacher note (answer): C. The harness opened it; the model only asked.

## Code

The same real model, asked the same question twice. Only the second time does the harness put your file list in front of it.

### Setup (once)

1. Make a free account at build.nvidia.com and create an API key. The free API has rate limits and is meant for learning and trying things out.
2. Install the package: `pip install openai`
3. Set the key in your own terminal. Never paste it into the chat or into your code.
   Windows PowerShell: `$env:NVIDIA_API_KEY="your key"`
   Mac or Linux: `export NVIDIA_API_KEY="your key"`

Models on the free API change. If you get an error that the model is not found, pick one with tool calling on build.nvidia.com and set it in `NVIDIA_MODEL`.

```python
import os
from openai import OpenAI

client = OpenAI(base_url="https://integrate.api.nvidia.com/v1",
                api_key=os.environ["NVIDIA_API_KEY"])
MODEL = os.environ.get("NVIDIA_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b")

def ask(messages, **extra):
    reply = client.chat.completions.create(
        model=MODEL, messages=messages, max_tokens=1000,
        extra_body={"chat_template_kwargs": {"enable_thinking": False}}, **extra)
    return reply.choices[0].message

listing = ["helpers.py", "inventory.py", "main.py", "notes.md"]
question = "How many Python files are in my project? Answer in one short line."

print("without files:", ask([{"role": "user", "content": question}]).content)

context = "Files: " + ", ".join(listing) + ". "      # the harness adds this
print("with files:", ask([{"role": "user", "content": context + question}]).content)
```

How to read it:

- `ask` is one model call with only the messages you pass in.
- `listing` is what the program knows about your folder; the model does not know it.
- `context` turns that list into text and puts it in front of the second question.

Teacher note (expected output): show this only AFTER the learner predicted and ran it. This is one example run: a real model words things differently and may choose differently, so compare the shape, not the words. If it differs, ask why.
```text
without files: I cannot see your project.
with files: You have 3 Python files.
```

Teacher note (question): Which of the two calls can answer correctly, and why?
Teacher note (hint): What does the model know in the first call?
Teacher note (answer): Only the second: it was shown the files.

## Wrap

The model is one part of an agent, and often not the biggest part. The harness decides what it sees, what it can do, and when it stops. Next, in "The Agent Loop", you stop doing it by hand: a program asks the model, runs the action, shows the result, and repeats.

### Go deeper (only if the learner asks)
The same model can give very different results in different harnesses. A coding agent needs file tools and strict rules about what it may delete. A browser agent needs a way to turn a messy page into text, and protection from bad content on the web. A chat assistant that lasts for weeks needs memory. You may never train a model, but you can build a good harness, and that is where much of the real work with agents happens today.

A note on names. You will see "prompt engineering", "context engineering" and "harness engineering". They fit inside each other. The prompt is the instruction. The context is everything the model sees. The harness is the whole system. In this course, "harness" always means the whole system around the model.

Do not build a harness by default. Every tool and loop is code you must write, test and keep working, and an agent can call the model many times for one task, which costs time and money. An agent that can act can also act wrongly: a model that can delete files can delete the wrong file. For many jobs, such as summarizing, translating or sorting messages, one good model call is enough. Start simple, and add a part only when a real failure shows you need it.

Teacher note (question): In one line: why did the same model give a better answer the second time?
Teacher note (hint): Did the model change, or what you sent it?
Teacher note (answer): It did not get smarter; the harness showed it the right information.
