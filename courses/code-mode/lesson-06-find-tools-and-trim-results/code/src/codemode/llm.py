# llm.py: the one place that talks to the language model.
from openai import OpenAI

from codemode import config

if not config.API_KEY:
    raise SystemExit("NVIDIA_API_KEY is not set. Get a free key at https://build.nvidia.com and put it in .env")

client = OpenAI(
    base_url=config.BASE_URL,  # NVIDIA's free hosted models
    api_key=config.API_KEY,    # a free key from build.nvidia.com
)


def ask(question: str) -> str:
    """One question in, one answer out. No tools yet."""
    reply = client.chat.completions.create(
        model=config.MODEL,
        max_tokens=500,
        messages=[{"role": "user", "content": question}],
        extra_body=config.NO_THINKING,
    )
    return reply.choices[0].message.content
