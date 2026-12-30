# Runs the LangChain samples and compares them with the output pasted in each lesson. They need the packages the
# lessons name, so the whole file is skipped without them:
#   pip install "langchain[mcp]" langchain-text-splitters numpy deepagents
import glob
import importlib.util
import os
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "courses", "langchain")
NEEDED = ("langchain", "langchain_text_splitters", "numpy", "deepagents", "fastmcp")
MISSING = [m for m in NEEDED if importlib.util.find_spec(m) is None]


def run(code):
    """What the learner sees: the printed text, plus the error line if the sample crashes."""
    env = {k: v for k, v in os.environ.items() if not k.endswith("API_KEY") and not k.startswith("LANGSMITH")}
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, "main.py")
        with open(path, "w", encoding="utf8") as f:
            f.write(code)
        r = subprocess.run([sys.executable, path], cwd=d, capture_output=True, text=True, timeout=60, env=env)
    out = r.stdout.rstrip()
    if r.returncode:
        errors = [line for line in r.stderr.splitlines() if "Error:" in line]
        out = (out + "\n" + errors[-1]).strip()
    return "\n".join(line.rstrip() for line in out.splitlines()) or "(nothing is printed)"


@unittest.skipIf(MISSING, f"not installed: {', '.join(MISSING)}")
class LangChainSamples(unittest.TestCase):
    def test_every_sample_prints_what_the_lesson_says(self):
        paths = sorted(glob.glob(os.path.join(ROOT, "lesson-*", "lesson.md")))
        self.assertEqual(len(paths), 23)
        for path in paths:
            with open(path, encoding="utf8") as f:
                text = f.read().replace("\r\n", "\n")
            stages = re.split(r"^(?=## (?:Problem|Concept|Code|Break|Wrap)$)", text, flags=re.M)[1:]
            # Problem, Code and Break each hold a python sample followed by its output
            for i in (0, 2, 3):
                shown = stages[i].split("Answer (for the teacher):")[0]
                pair = re.search(r"^```python\n(.*?)\n```\n.*?^```text\n(.*?)\n```$", shown, re.M | re.S)
                where = f"{os.path.basename(os.path.dirname(path))} stage {i + 1}"
                with self.subTest(where):
                    if pair is None:  # the break reruns the Code sample
                        self.assertIn("Run the same code again.", stages[i])
                        continue
                    self.assertEqual(run(pair.group(1)), pair.group(2))


if __name__ == "__main__":
    unittest.main()
