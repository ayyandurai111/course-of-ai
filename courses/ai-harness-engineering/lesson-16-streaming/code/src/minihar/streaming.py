# streaming.py  (Lesson 16: show the answer while it is written)
import json
import os
from types import SimpleNamespace as NS

from minihar import config, llm

STREAM = os.environ.get("MINIHAR_STREAM", "1") == "1"  # show the lead agent's answer while it is written
LAST_STREAMED = {"text": None}  # so main() does not print the same answer twice


def collect_stream(stream, messages, show):
    """Read a streamed answer piece by piece. Print the words as they come, and build the same
    kind of reply object that a normal (non-streamed) call returns."""
    text, calls, usage = "", {}, None
    for chunk in stream:
        if getattr(chunk, "usage", None):
            usage = chunk.usage  # the last chunk carries the token counts, if the provider sends them
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta
        if delta.content:
            text += delta.content
            if show:
                print(delta.content, end="", flush=True)
        for piece in delta.tool_calls or []:
            # A tool call arrives in pieces: the id and name first, the arguments a few characters at a time.
            c = calls.setdefault(piece.index, {"id": "", "name": "", "arguments": ""})
            if piece.id:
                c["id"] = piece.id
            if piece.function and piece.function.name:
                c["name"] = piece.function.name
            if piece.function and piece.function.arguments:
                c["arguments"] += piece.function.arguments
    if show and text:
        print()
        LAST_STREAMED["text"] = text
    tool_calls = [NS(id=c["id"], function=NS(name=c["name"], arguments=c["arguments"])) for _, c in sorted(calls.items())]
    tokens = usage.prompt_tokens if usage else len(json.dumps(messages)) // 4  # a rough guess if no count came
    return NS(usage=NS(prompt_tokens=tokens), choices=[NS(message=NS(content=text, tool_calls=tool_calls or None))])


def ask_model(system, messages, tools, label):
    args = dict(
        model=config.MODEL, max_tokens=1000, extra_body=config.NO_THINKING, tools=tools,
        messages=[{"role": "system", "content": system}] + messages,
    )
    if STREAM and label == "lead":
        stream = llm.client.chat.completions.create(stream=True, stream_options={"include_usage": True}, **args)
        return collect_stream(stream, messages, show=True)
    return llm.client.chat.completions.create(**args)  # helpers and background jobs stay quiet
