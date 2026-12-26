# models.py  (Lesson 6: which models to compare)
# Model names change often. If one is refused, open https://build.nvidia.com, pick a current model that can call tools,
# and set SKILLKIT_MODELS in .env, for example:  SKILLKIT_MODELS=model-one,model-two
import os

DEFAULT_MODELS = [
    "mistralai/mistral-large-4-1t-a52b",
    "nvidia/nemotron-3-super-120b-a12b",
]


def get_models():
    raw = os.environ.get("SKILLKIT_MODELS", "")
    chosen = [m.strip() for m in raw.split(",") if m.strip()]
    return chosen or DEFAULT_MODELS
