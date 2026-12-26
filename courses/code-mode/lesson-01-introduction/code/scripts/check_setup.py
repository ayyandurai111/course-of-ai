"""check_setup.py: check that your computer is ready. It makes no model call and costs nothing."""
import importlib.util
import sys

from codemode import config

problems = []

print(f"Python: {sys.version.split()[0]}")
if sys.version_info < (3, 10):
    problems.append("Python is too old. Install Python 3.10 or newer.")

if importlib.util.find_spec("openai") is None:
    problems.append("The 'openai' package is missing. Run: pip install -r requirements.txt")
else:
    print("openai package: found")

# Only say whether the key exists. Never print the key itself.
key = config.API_KEY
if not key:
    problems.append(
        "NVIDIA_API_KEY is not set. Get a free key at https://build.nvidia.com, copy .env.example to .env, "
        "and paste the key there (or set it as an environment variable)."
    )
elif not key.startswith("nvapi-"):
    problems.append("NVIDIA_API_KEY is set, but NVIDIA keys start with 'nvapi-'. Check that you copied the whole key.")
else:
    print("NVIDIA_API_KEY: set")

if problems:
    print("\nNot ready yet:")
    for p in problems:
        print(f"- {p}")
    sys.exit(1)
print("\nAll good. Your computer is ready.")
