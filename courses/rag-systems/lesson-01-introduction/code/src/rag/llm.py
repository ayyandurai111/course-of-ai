# llm.py: one function that talks to the language model.
from openai import OpenAI

from rag import config

_client = None


def client():
    global _client
    if _client is None:
        if not config.API_KEY:
            raise SystemExit("NVIDIA_API_KEY is not set. Get a free key at https://build.nvidia.com .")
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
    return resp.choices[0].message.content or ""
