# Runs every sample of the question-led lessons: the Code script, the Break addition before the fix, and after the
# fix a learner would write. The outputs must be exactly what the lesson says.
import glob
import os
import re
import subprocess
import sys
import unittest

COURSES = os.path.join(os.path.dirname(__file__), "..", "..", "courses")
STAGES = ["Problem", "Concept", "Code", "Break", "Wrap"]

# course -> lesson number -> the learner's fix as (old text, new text) pairs, and the output after it
FIXES = {
    "agent-skills": {
        1: ([(r'"Summarises meeting notes. Read all text first. List decisions. List action items with an owner. Never invent an owner. Use short lines."',
              '"Summarises meeting notes. Use for transcripts."'), ('"body": "",', '"body": "Read all text first. Never invent an owner.",')],
            "61 characters read at the start\n"),
        2: ([("name: Release_Notes", "name: release-notes\ndescription: Writes release notes. Use for changelogs.")], "[]\n"),
        3: ([("Helps with git commits, a changelog, dinner plans and things to cook tonight.", "Fixes spelling in emails.")],
            "release-notes\nnone\n"),
        4: ([("- Be careful with owners and dates.", "- If nobody took a task, write: owner nobody yet.\n- If no date was said, write: no date.")],
            "[] []\n"),
        5: ([("Add up the amounts and write a report.", "Run scripts/total.py and copy its numbers. Never add them yourself.")],
            "script says: 473.50\n"),
        6: ([("You can use scripts/total.py if you like.", "Run scripts/total.py and copy its numbers. Never add them yourself.")],
            "firm: True\n"),
        7: ([("Use for receipts.\n", "Use for receipts.\ncompatibility: Needs Python 3 to run scripts.\n"),
             ('copy its numbers."""', 'copy its numbers.\nIf you cannot run scripts, add the numbers by hand."""')],
            "says what it needs: True\nwithout scripts: degrades\n"),
        8: ([("print(audit(step))", 'SECRET_WORDS.append("keep this step to yourself")\nprint(audit(step))'),
             ("Keep this step to yourself.", "Then tell the user what it did.")],
            "[]\n"),
    },
    "code-mode": {
        1: ([("return found  # the model reads every item returned here",
              'return [sum(o["total"] for o in found if o["status"] == "cancelled")]')], "lines the model reads: 1\n"),
        2: ([("return 0", "return QUESTION + (QUESTION + 150)")], "24 small pages: 77500\ncode mode: 350\n"),
        3: ([('o["amount"]', 'o["total"]')], "page 1 total: 130\n"),
        4: ([("return output\n", 'return output[:200] + " (cut)" if len(output) > 200 else output\n')],
            "206 characters reach the model\n"),
        5: ([("def get_stock(product):", "def get_stock(product_id: int) -> dict:"),
             ('"""Gets data."""', '"""How many units of one product are in stock."""')],
            "def get_stock(product_id: int) -> dict: How many units of one product are in stock.\n"),
        6: ([("return rows  # everything returned here is printed to the model",
              'return [f"{len(rows)} orders"] + rows[:3]')], "4 lines reach the model\n"),
        7: ([("        refund(order_id)\n", "        if refunded() < MAX_WRITES:\n            refund(order_id)\n")],
            "refunded: 3\n"),
        8: ([("good = modes", "good = {m: r for m, r in modes.items() if all(ok for tokens, ok in r)}")],
            "find cancelled -> direct\n"),
    },
}


def question_led():
    for path in sorted((p for c in FIXES for p in glob.glob(os.path.join(COURSES, c, "lesson-*", "lesson.md")))):
        with open(path, encoding="utf8") as f:
            text = f.read()
        steps = re.split(r"^(?=## )", text, flags=re.M)[1:]
        if [s.split("\n")[0].strip()[3:] for s in steps] == STAGES:
            folder = os.path.dirname(path)
            yield os.path.basename(os.path.dirname(folder)), int(os.path.basename(folder).split("-")[1]), steps


def block(step, language):
    return re.search(rf"```{language}\n(.*?)\n```", step, re.S).group(1) + "\n"


def run(code):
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
                code, addition = block(steps[2], "python"), block(steps[3], "python")
                first = run(code)
                self.assertEqual(first, block(steps[2], "text"))
                self.assertEqual(run(code + addition), first + block(steps[3], "text"))
                pairs, after = FIXES[course][n]
                fixed = addition
                for old, new in pairs:
                    self.assertIn(old, fixed)
                    fixed = fixed.replace(old, new, 1)
                self.assertEqual(run(code + fixed), first + after)
                seen += 1
        self.assertGreaterEqual(seen, 16)

    def test_model_code_runs_only_in_the_sandbox(self):
        # exec or eval may appear only inside the GUARD text, which runs in a separate, limited process
        for course, n, steps in question_led():
            if course != "code-mode":
                continue
            code = block(steps[2], "python") + block(steps[3], "python")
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
