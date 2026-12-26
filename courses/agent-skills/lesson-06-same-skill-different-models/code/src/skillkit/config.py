# config.py: every setting lives here, so changing a model or a limit is a one-line change.
import os
from pathlib import Path

# The project root is the folder that holds pyproject.toml. Everything else is found from here,
# so the code works no matter which folder you run it from.
ROOT = Path(__file__).resolve().parents[2]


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

# The folder that holds your skills. Every folder inside it that has a SKILL.md file is one skill.
SKILLS_DIR = Path(os.environ.get("SKILLKIT_SKILLS", ROOT / "skills"))

BASE_URL = os.environ.get("BASE_URL", "https://integrate.api.nvidia.com/v1")  # NVIDIA's free hosted models
API_KEY = os.environ.get("NVIDIA_API_KEY", "")  # a free key from build.nvidia.com

# Language model page: https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b
# Model names change over time. Set MODEL to use another model that can call tools.
MODEL = os.environ.get("MODEL", "mistralai/mistral-large-4-1t-a52b")
# This model only thinks before it answers if we send reasoning_effort. We do not send it, so answers are fast.
NO_THINKING = {}
