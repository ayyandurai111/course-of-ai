# config.py: every setting lives here, so changing a model or a folder is a one-line change.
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

# ChatNVIDIA reads the key from the NVIDIA_API_KEY environment variable, and the line above puts the
# value from .env there. The key is never written in code and never printed.
API_KEY = os.environ.get("NVIDIA_API_KEY", "")  # a free key from build.nvidia.com

# Model names change over time. Pick a model that can call tools (see build.nvidia.com), and set MODEL
# in .env or in your shell to use another one.
MODEL = os.environ.get("MODEL", "mistralai/mistral-large-4-1t-a52b")

# The folder the agent's file tools may touch. Your own code and .env are not in it, so they are out of reach.
WORKSPACE = ROOT / "workspace"

# The most graph steps one agent run may take (each model call and each tools run is one step).
# This is the brake that stops an agent that never finishes.
RECURSION_LIMIT = 12
