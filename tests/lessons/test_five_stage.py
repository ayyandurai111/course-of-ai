# Question-led lessons (Problem, Concept, Code, Break, Wrap): every sample runs with plain Python (no packages, no
# API key), prints what the lesson says it prints, and the teacher's fix really changes the broken output.
import glob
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


def run(code):
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run(
            [sys.executable, "-I", "-c", code],
            cwd=d,
            capture_output=True,
            text=True,
            timeout=20,
            env={"PATH": os.environ.get("PATH", "")},
        )
    if r.returncode:
        raise AssertionError(r.stderr)
    return r.stdout.rstrip("\n")


def apply(code, fix):
    lines = fix.split("\n")
    old = "\n".join(x[1:] for x in lines if x.startswith("-"))
    new = "\n".join(x[1:] for x in lines if x.startswith("+"))
    assert old and code.count(old) == 1, f"the fix does not match the code: {old!r}"
    return code.replace(old, new)


class FiveStageLessons(unittest.TestCase):
    def test_the_harness_course_is_converted(self):
        n = sum(1 for p, _ in lessons() if p.startswith("ai-harness-engineering"))
        self.assertEqual(n, 17)

    def test_every_code_sample_prints_the_expected_output(self):
        for where, stages in lessons():
            with self.subTest(where):
                (code,), (out,) = blocks(stages[2], "python"), blocks(stages[2], "text")
                self.assertEqual(run(code), out)

    def test_every_break_and_its_fix(self):
        for where, stages in lessons():
            with self.subTest(where):
                (code,), (fix,) = blocks(stages[3], "python"), blocks(stages[3], "fix")
                before, after = blocks(stages[3], "text")
                self.assertEqual(run(code), before)
                self.assertEqual(run(apply(code, fix)), after)
                self.assertNotEqual(before, after)
                added = [x for x in fix.split("\n") if x.startswith("+")]
                self.assertIn(len(added), (1, 2, 3), "the learner writes 1 to 3 lines")


if __name__ == "__main__":
    unittest.main()
