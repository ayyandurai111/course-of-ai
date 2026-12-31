# Runs every sample of the question-led lessons: the Code script. The outputs must be exactly what the lesson says.
import glob
import json
import os
import re
import subprocess
import sys
import unittest


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stand_in  # noqa: E402  (local stand-in for NVIDIA's API)

COURSES = os.path.join(os.path.dirname(__file__), "..", "..", "courses")
STAGES = ["Problem", "Concept", "Code", "Wrap"]

COURSE_IDS = ["agent-skills", "code-mode"]


def question_led():
    for path in sorted((p for c in COURSE_IDS for p in glob.glob(os.path.join(COURSES, c, "lesson-*", "lesson.md")))):
        with open(path, encoding="utf8") as f:
            text = f.read()
        steps = re.split(r"^(?=## )", text, flags=re.M)[1:]
        if [s.split("\n")[0].strip()[3:] for s in steps] == STAGES:
            folder = os.path.dirname(path)
            yield os.path.basename(os.path.dirname(folder)), int(os.path.basename(folder).split("-")[1]), steps


def block(step, language):
    return re.search(rf"```{language}\n(.*?)\n```", step, re.S).group(1) + "\n"


def run(code, replies=()):
    if stand_in.URL in code:
        return stand_in.run(code, replies) + "\n"
    done = subprocess.run([sys.executable, "-I", "-c", code], capture_output=True, text=True, timeout=30)
    assert done.returncode == 0, done.stderr
    return done.stdout


class QuestionLed(unittest.TestCase):
    def test_teacher_notes(self):
        for course, n, steps in question_led():
            for name, step in zip(STAGES, steps):
                notes = [l for l in step.split("\n") if l.startswith("Teacher note: ")]
                self.assertEqual(len(notes), 1, f"{course} {n} {name}")
                for part in ("Hint:", "Answer:"):
                    self.assertIn(part, notes[0], f"{course} {n} {name}")
                self.assertRegex(notes[0], r"[Qq]uestion", f"{course} {n} {name}")

    def test_samples_print_what_the_lesson_says(self):
        seen = 0
        for course, n, steps in question_led():
            with self.subTest(course=course, lesson=n):
                code = block(steps[2], "python")
                folder = glob.glob(os.path.join(COURSES, course, f"lesson-{n:02}-*"))[0]
                with open(os.path.join(os.path.dirname(__file__), "replies", course,
                                       os.path.basename(folder) + ".json"), encoding="utf8") as f:
                    replies = json.load(f)
                self.assertEqual(run(code, replies["code"]), block(steps[2], "text"))
                seen += 1
        self.assertGreaterEqual(seen, 14)

    def test_model_code_runs_only_in_the_sandbox(self):
        # exec or eval may appear only inside the GUARD text, which runs in a separate, limited process
        for course, n, steps in question_led():
            if course != "code-mode":
                continue
            code = block(steps[2], "python")
            outside = re.sub(r'GUARD = """.*?"""', "", code, flags=re.S)
            self.assertNotRegex(outside, r"\b(exec|eval|compile)\(", f"lesson {n}")

    def test_the_lesson_4_sandbox_blocks_escapes(self):
        steps = next(s for c, n, s in question_led() if c == "code-mode" and n == 4)
        base = block(steps[2], "python").split("print(sandbox(")[0]
        marker = "nvapi-SECRET-marker"
        attacks = [
            "import os",
            "from os import environ",
            "print(print.__self__.__import__('os').environ)",
            "print(__builtins__)",
            "print(().__class__.__base__.__subclasses__())",
            "match 1:\n case object(__class__=c):\n  print(c)",
            "f = lambda: 1",
            "x = print[0]",
            "print(__import__('os'))",
            "print(open('/etc/hostname'))",
            "print(eval('1'))",
            "print(globals())",
        ]
        script = base + "".join(f"print(sandbox({a!r}))\n" for a in attacks)
        env = dict(os.environ, NVIDIA_API_KEY=marker)
        out = subprocess.run([sys.executable, "-I", "-c", script], capture_output=True, text=True, env=env, timeout=60)
        self.assertEqual(out.returncode, 0, out.stderr)
        lines = out.stdout.strip().split("\n")
        self.assertEqual(len(lines), len(attacks), out.stdout)
        self.assertNotIn(marker, out.stdout)
        for attack, line in zip(attacks, lines):
            self.assertRegex(line, r"^(refused: |NameError )", attack)


if __name__ == "__main__":
    unittest.main()
