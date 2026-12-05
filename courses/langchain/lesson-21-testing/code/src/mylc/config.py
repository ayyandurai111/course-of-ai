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

# ---- RAG settings (the RAG Foundations lesson) ----
# NVIDIA model names change over time, so check build.nvidia.com. These are the same defaults as the RAG course.
EMBED_MODEL = os.environ.get("EMBED_MODEL", "nvidia/nemotron-3.5-embed-1b")
RERANK_MODEL = os.environ.get("RERANK_MODEL", "nvidia/nemotron-3.5-rerank-8b")

DOCS_DIR = ROOT / "data" / "docs"  # the documents the agent may answer from
INDEX_PATH = ROOT / "data" / "index" / "store.json"  # where the embedded chunks are saved

CHUNK_SIZE = 300  # the longest chunk, in characters
CHUNK_OVERLAP = 40  # characters repeated between neighbouring chunks
TOP_K = 3  # how many chunks a search returns

# ---- Context settings (the Context Engineering lesson). The numbers are small on purpose, so you can SEE them work. ----
SUMMARY_TRIGGER_MESSAGES = 10  # summarize when the conversation reaches this many messages
SUMMARY_KEEP_MESSAGES = 4  # ... and keep this many of the newest messages as they are
CLEAR_TOOLS_TRIGGER_TOKENS = 500  # clear old tool results when the context is bigger than this (approximate tokens)
CLEAR_TOOLS_KEEP = 2  # always keep the newest tool results

# ---- Guardrail limits (the Guardrails lesson) ----
MAX_MODEL_CALLS = 8  # one run may call the model at most this many times
MAX_TOOL_CALLS = 6  # one run may run tools at most this many times

# ---- Deep agent settings (the Deep Agents lesson) ----
DEEP_RECURSION_LIMIT = 80  # a deep agent plans, delegates and writes files, so it needs more steps than a simple agent
