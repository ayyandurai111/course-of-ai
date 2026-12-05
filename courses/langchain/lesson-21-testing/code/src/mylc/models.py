# models.py: the one place that creates the chat model. Every other file calls get_model().
from langchain_nvidia_ai_endpoints import ChatNVIDIA

from mylc import config


def get_model(temperature: float = 0.2, max_tokens: int = 512, **extra):
    """Make a chat model.

    temperature: how random the answers are (0 = as steady as possible, 1 = more varied).
    max_tokens:  the longest answer the model may write.
    extra:       any other parameter ChatNVIDIA accepts (see its reference page).
    """
    return ChatNVIDIA(
        model=config.MODEL,
        temperature=temperature,
        max_tokens=max_tokens,
        **extra,
    )
