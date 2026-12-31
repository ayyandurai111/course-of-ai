# Question-led lessons (Problem, Concept, Code, Wrap): every sample runs, prints what the lesson says it
# prints. Samples that call NVIDIA's API (the AI harness
# Code stages) run against a stand-in (fake_nvidia.py): no key, no network, fixed replies.
import glob
import importlib.util
import os
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "courses")
FLOW = "Teacher note (flow: five stages)"


def lessons():
    for path in sorted(glob.glob(os.path.join(ROOT, "*", "lesson-*", "lesson.md"))):
        with open(path, encoding="utf8") as f:
            text = f.read().replace("\r\n", "\n")
        if FLOW in text:
            stages = re.split(r"^(?=## )", text, flags=re.M)[1:]
            yield os.path.relpath(path, ROOT), stages


def blocks(stage, lang):
    return re.findall(rf"^```{lang}\n(.*?)\n```$", stage, flags=re.M | re.S)


HERE = os.path.dirname(os.path.abspath(__file__))


def run(code, lesson=None):
    with tempfile.TemporaryDirectory() as d:
        command = ["-c", code]
        if lesson:  # a real file, because the MCP sample starts itself as a server
            path = os.path.join(d, "sample.py")
            with open(path, "w", encoding="utf8") as f:
                f.write(code)
            command = ["-c", (
                f"import os, runpy, sys; sys.path.insert(0, {HERE!r}); import fake_nvidia; "
                f"fake_nvidia.install({lesson}); os.environ['NVIDIA_API_KEY'] = 'test'; "
                f"sys.argv = [{path!r}]; runpy.run_path({path!r}, run_name='__main__')"
            )]
        r = subprocess.run(
            [sys.executable, "-I", *command],
            cwd=d,
            capture_output=True,
            text=True,
            timeout=20,
            env={"PATH": os.environ.get("PATH", "")},
        )
    if r.returncode:
        raise AssertionError(r.stderr)
    return r.stdout.rstrip("\n")


class FiveStageLessons(unittest.TestCase):
    def test_the_harness_course_is_converted(self):
        n = sum(1 for p, _ in lessons() if p.startswith("ai-harness-engineering"))
        self.assertEqual(n, 16)

    def test_every_code_sample_prints_the_expected_output(self):
        for where, stages in lessons():
            with self.subTest(where):
                (code,), (out,) = blocks(stages[2], "python"), blocks(stages[2], "text")
                lesson = None
                if "integrate.api.nvidia.com" in code:
                    if "from mcp" in code and not importlib.util.find_spec("mcp"):
                        self.skipTest("pip install mcp to test the MCP sample")
                    lesson = int(re.search(r"lesson-(\d+)", where).group(1))
                self.assertEqual(run(code, lesson), out)


if __name__ == "__main__":
    unittest.main()
