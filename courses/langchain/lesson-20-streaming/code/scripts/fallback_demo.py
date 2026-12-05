"""fallback_demo.py: the first model is broken, so the agent falls back to a working one.
Run: python scripts/fallback_demo.py"""
from langchain_core.language_models.chat_models import BaseChatModel

from mylc.agent import build_agent
from mylc.middleware.resilience import model_resilience
from mylc.models import get_model

calls = []


class BrokenModel(BaseChatModel):
    """A model that is always down. A chat model needs two things: a name and a _generate method."""

    @property
    def _llm_type(self) -> str:
        return "broken"

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):
        calls.append(1)
        raise ConnectionError("the first model is down")


agent = build_agent(model=BrokenModel(), tools=[], middleware=model_resilience(get_model(temperature=0), max_retries=1))
result = agent.invoke({"messages": [{"role": "user", "content": "Say hello in five words."}]})
print("Agent:", result["messages"][-1].content)
print(f"The broken model was tried {len(calls)} times before the fallback answered.")
