import json
import os
import re
import subprocess
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import stand_in

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "courses")


def question_led():
    for course in ["rag-systems"]:
        cdir = os.path.join(ROOT, course)
        if not os.path.isdir(cdir):
            continue
        for folder in sorted(f for f in os.listdir(cdir) if f.startswith("lesson-")):
            with open(os.path.join(cdir, folder, "lesson.md"), encoding="utf8") as f:
                text = f.read()
            if "\nFormat: question-led\n" in text:
                yield f"{course}/{folder}", re.split(r"^(?=## )", text, flags=re.M)[1:]


class QuestionLed(unittest.TestCase):
    def test_every_stage_sample_prints_what_the_lesson_says(self):
        count = 0
        for where, steps in question_led():
            count += 1
            self.assertEqual(len(steps), 4, where)
            code = steps[2]
            program = re.search(r"```python\n(.*?)\n```", code, re.S)[1]
            expected = re.search(r"```text\n(.*?)\n```", code, re.S)[1]
            for source, want in ((program, expected),):
                if stand_in.URL in source or stand_in.RERANK_URL in source:
                    path = os.path.join(os.path.dirname(__file__), "replies", where + ".json")
                    with open(path, encoding="utf8") as f:
                        replies = json.load(f)["code"]
                    self.assertEqual(stand_in.run(source, replies), want, where)
                    continue
                run = subprocess.run([sys.executable, "-I", "-c", source], capture_output=True, text=True, timeout=20)
                self.assertEqual(run.returncode, 0, f"{where}: {run.stderr}")
                self.assertEqual(run.stdout.rstrip("\n"), want, where)
        self.assertGreaterEqual(count, 26)


if __name__ == "__main__":
    unittest.main()
