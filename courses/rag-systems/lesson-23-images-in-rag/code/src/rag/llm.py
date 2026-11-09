# llm.py: one function that talks to the language model, plus a helper to read JSON answers.
import json
import re

from openai import OpenAI

from rag import config
from rag.retry import with_retry

_client = None
last_usage = {}  # token counts of the latest call, if the provider reports them


def client():
    global _client
    if _client is None:
        if not config.API_KEY:
            raise SystemExit("NVIDIA_API_KEY is not set. Get a free key at build.nvidia.com.")
        _client = OpenAI(base_url=config.BASE_URL, api_key=config.API_KEY)
    return _client


def chat(messages, max_tokens=800):
    """Send a list of messages, return the model's answer as text."""
    resp = client().chat.completions.create(
        model=config.LLM_MODEL,
        messages=messages,
        temperature=0,
        max_tokens=max_tokens,
        extra_body=config.NO_THINKING,
    )
    global last_usage
    last_usage = resp.usage.model_dump() if getattr(resp, "usage", None) else {}
    return resp.choices[0].message.content or ""


chat = with_retry(chat)  # survive rate limits and short outages


def extract_json(text, default=None):
    """Models often wrap JSON in words or code fences. Find the first {...} or [...] and parse it."""
    match = re.search(r"(\{.*\}|\[.*\])", text, re.S)
    if not match:
        return default
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return default
