# llm.py: the one place that talks to the language model.
from openai import OpenAI

from minihar import config

if not config.API_KEY:
    raise SystemExit("NVIDIA_API_KEY is not set. Get a free key at https://build.nvidia.com and put it in .env")

client = OpenAI(
    base_url=config.BASE_URL,  # NVIDIA's free hosted models
    api_key=config.API_KEY,    # a free key from build.nvidia.com
    max_retries=4,             # the SDK retries temporary errors for us
    timeout=60.0,              # give up on one call after 60 seconds
)


def ask(question: str, extra: str = "") -> str:
    prompt = f"{extra}\n\n{question}" if extra else question
    reply = client.chat.completions.create(
        model=config.MODEL,
        max_tokens=500,
        messages=[{"role": "user", "content": prompt}],
        extra_body=config.NO_THINKING,
    )
    return reply.choices[0].message.content
