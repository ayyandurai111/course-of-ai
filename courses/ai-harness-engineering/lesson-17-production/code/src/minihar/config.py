# config.py: every setting lives here, so changing a model or a folder is a one-line change.
import os
from pathlib import Path

# The project root is the folder that holds pyproject.toml. Everything else is found from here,
# so the code works no matter which folder you run it from.
ROOT = Path(__file__).resolve().parents[2]
EVALS_DIR = ROOT / "evals"  # test tasks and the small world they run in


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

# The workspace is the folder the AGENT works in. It is not the folder with our own code.
# Set MINIHAR_WORKSPACE to point the agent at another folder.
WORKSPACE = Path(os.environ.get("MINIHAR_WORKSPACE", ROOT / "workspace"))

BASE_URL = os.environ.get("BASE_URL", "https://integrate.api.nvidia.com/v1")  # NVIDIA's free hosted models
API_KEY = os.environ.get("NVIDIA_API_KEY", "")  # a free key from build.nvidia.com

# Files the app makes (notes, traces, runs) live in var/. It is never put in git.
# MINIHAR_VAR lets a test run use its own folder.
VAR_DIR = Path(os.environ.get("MINIHAR_VAR", ROOT / "var"))
VAR_DIR.mkdir(parents=True, exist_ok=True)
NOTES_PATH = VAR_DIR / "notes.md"
TRACE_PATH = VAR_DIR / "trace.jsonl"
RUNS_DIR = VAR_DIR / "runs"        # one checkpoint file per unfinished job
JOBS_DIR = VAR_DIR / "jobs"        # job files the worker picks up
RESULTS_DIR = VAR_DIR / "results"  # one answer file per finished job

# The system prompt lives in a file, so you can read and change it without touching code.
# MINIHAR_PROMPT can point to another file, relative to the project folder (for example prompts/junk.md).
PROMPTS_DIR = ROOT / "prompts"
PROMPT_PATH = ROOT / os.environ.get("MINIHAR_PROMPT", "prompts/system.md")

# Skills: small folders of know-how. MINIHAR_SKILLS_DIR lets a test run use its own copy.
SKILLS_DIR = Path(os.environ.get("MINIHAR_SKILLS_DIR", ROOT / "skills"))
SKILLS_LOCK = Path(os.environ.get("MINIHAR_SKILLS_LOCK", ROOT / "skills.lock"))  # the skills a person approved

# Language model page: https://build.nvidia.com/mistralai/mistral-large-4-1t-a52b
# Model names change over time. Set MODEL to use another model that can call tools.
MODEL = os.environ.get("MODEL", "mistralai/mistral-large-4-1t-a52b")
# This model only thinks before it answers if we send reasoning_effort. We do not send it, so answers are fast.
NO_THINKING = {}
