"""check_setup.py: check that your computer is ready. It makes no model call and costs nothing."""
import importlib.util
import sys
from importlib import metadata

from mylc import config

problems = []

print(f"Python: {sys.version.split()[0]}")
if sys.version_info < (3, 11):
    problems.append("Python is too old. Install Python 3.11 or newer.")

for module, package in (("langchain", "langchain"), ("langchain_nvidia_ai_endpoints", "langchain-nvidia-ai-endpoints")):
    if importlib.util.find_spec(module) is None:
        problems.append(f"The '{package}' package is missing. Run: pip install -r requirements.txt")
    else:
        print(f"{package}: {metadata.version(package)}")

# This course uses the LangChain 1.x way of building agents (create_agent), and some middleware in later
# lessons needs version 1.4 or newer.
try:
    major, minor = (int(part) for part in metadata.version("langchain").split(".")[:2])
    if (major, minor) < (1, 4):
        problems.append("LangChain is older than 1.4. Run: pip install -U langchain")
except metadata.PackageNotFoundError:
    pass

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
