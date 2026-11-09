# config.py: every setting lives here, so changing a provider or model is a one-line change.
import os
from pathlib import Path

# The project root is the folder that holds pyproject.toml. Everything else is found from here,
# so the code works no matter which folder you run it from.
ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data"    # documents the app reads
EVALS_DIR = ROOT / "evals"  # questions that measure quality
VAR_DIR = ROOT / "var"      # files the app makes: databases, logs, caches. Never in git.
VAR_DIR.mkdir(exist_ok=True)


def _load_env_file():
    """Read KEY=value lines from the .env file (if there is one) so secrets never sit in code."""
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_env_file()

# NVIDIA's hosted models. A free key from build.nvidia.com goes in the NVIDIA_API_KEY variable.
BASE_URL = os.environ.get("BASE_URL", "https://integrate.api.nvidia.com/v1")
API_KEY = os.environ.get("NVIDIA_API_KEY", "")

# Model names. Check build.nvidia.com for the current list, they change over time.
# Language model page: https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b
LLM_MODEL = os.environ.get("LLM_MODEL", "mistralai/mistral-large-4-1t-a52b")
# Embedding model page, with Python example code: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python
EMBED_MODEL = os.environ.get("EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b")
# Reranker model page, with Python example code: https://build.nvidia.com/nvidia/nemotron-3_5-rerank-8b?snippet_tab=Python
RERANK_MODEL = os.environ.get("RERANK_MODEL", "nvidia/nemotron-3.5-rerank-8b")
RERANK_URL = os.environ.get(
    "RERANK_URL",
    "https://ai.api.nvidia.com/v1/retrieval/" + RERANK_MODEL + "/reranking",
)

# This model only thinks before it answers if we send reasoning_effort. We do not send it, so answers are fast.
NO_THINKING = {}

# Below this similarity, a chunk is treated as "not about the question".
# The right number depends on your model and documents. Lesson 15 shows how to measure it.
MIN_SCORE = float(os.environ.get("MIN_SCORE", "0.25"))

# A cached answer is reused only if the new question is at least this similar to the old one.
# Answers need a STRICT number. Too low and a different question gets the wrong answer.
SEM_THRESHOLD = float(os.environ.get("SEM_THRESHOLD", "0.97"))

# A model that can read pictures. Mistral Large 4 reads text and pictures, so it is the default. Set VISION_MODEL to use another one.
VISION_MODEL = os.environ.get("VISION_MODEL", LLM_MODEL)
