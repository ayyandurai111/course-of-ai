# Checks the code timing of every lesson in every course: teach, then code, then save progress.
#   - Step 1 never gets the code.
#   - The code is fetched with get_code(N) in step 2 (N is the lesson's own number).
#   - A lesson with 2 steps gets its code in the last step; a lesson with 3 or more steps gets it in step 2,
#     because a later step (Break it, the goal question ...) needs it.
#   - No later step asks for the code again, and every lesson has code files.
# And the text agrees with the server-side locks (server/gates.ts):
#   - No lesson tells the AI not to wait for the learner, or to fetch the next step at once.
#   - Every lesson has the standard lock note (check_answer, check_run).
#   - Every lesson's step 1 ends with ONE understanding question note, which names check_answer.
import json
import os
import re
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "courses")


def _category(cdir):
    with open(os.path.join(cdir, "course.json"), encoding="utf8") as f:
        return json.load(f).get("category", "developer")


def lessons():
    for course in sorted(os.listdir(ROOT)):
        cdir = os.path.join(ROOT, course)
        if not os.path.isdir(cdir):
            continue
        if _category(cdir) != "developer":  # professional courses have no code
            continue
        for folder in sorted(f for f in os.listdir(cdir) if f.startswith("lesson-")):
            n = int(folder.split("-")[1])
            text = open(os.path.join(cdir, folder, "lesson.md"), encoding="utf8").read()
            steps = re.split(r"^(?=## )", text, flags=re.M)[1:]
            yield course, folder, n, steps


class CodeFlow(unittest.TestCase):
    def test_every_lesson_gets_its_code_in_step_2(self):
        count = 0
        for course, folder, n, steps in lessons():
            count += 1
            where = f"{course}/{folder}"
            self.assertGreaterEqual(len(steps), 2, where)
            self.assertNotIn("Call get_code", steps[0], f"{where}: step 1 must not get the code")
            self.assertNotIn("get_code(", steps[0], f"{where}: step 1 must not get the code")
            self.assertIn(f"get_code({n}", steps[1], f"{where}: step 2 must call get_code({n})")
            for i, s in enumerate(steps[2:], 3):
                self.assertNotIn("Call get_code", s, f"{where}: step {i} asks for the code again")
            code = os.path.join(ROOT, course, folder, "code")
            self.assertTrue(any(files for _, _, files in os.walk(code)), f"{where}: no code files")
        self.assertGreaterEqual(count, 44)

    def test_no_lesson_tells_the_ai_not_to_wait(self):
        forbidden = [
            "Do NOT wait for the learner's answer",
            "fetch the next step at once",
        ]
        wider = re.compile(r"do not wait|without waiting|No gate in this step|^GATE", re.I | re.M)
        count = 0
        for course, folder, n, steps in lessons():
            count += 1
            text = "".join(steps)
            where = f"{course}/{folder}"
            for phrase in forbidden:
                self.assertNotIn(phrase, text, f"{where}: contradicts the server locks")
            self.assertIsNone(wider.search(text), f"{where}: tells the AI not to wait")
        self.assertGreaterEqual(count, 44)

    def test_every_lesson_has_the_standard_lock_note(self):
        for course, folder, n, steps in lessons():
            path = os.path.join(ROOT, course, folder, "lesson.md")
            text = open(path, encoding="utf8").read()
            notes = [l for l in text.split("\n") if l.startswith("Teacher note (lock rules")]
            self.assertEqual(len(notes), 1, f"{course}/{folder}: exactly one lock note")
            for word in ("check_answer", "check_run", "WAIT", "the server refuses"):
                self.assertIn(word, notes[0], f"{course}/{folder}: lock note lacks {word}")
            engagement = [l for l in text.split("\n") if l.startswith("Teacher note (engagement rules")]
            for line in engagement:
                self.assertNotIn("never ask the learner to answer", line, f"{course}/{folder}")

    def test_step_1_ends_with_one_understanding_question(self):
        for course, folder, n, steps in lessons():
            where = f"{course}/{folder}"
            step1 = steps[0]
            self.assertTrue(step1.startswith("## Step 1"), where)
            notes = re.findall(r"^Teacher note: .*$", step1, flags=re.M)
            self.assertTrue(notes, f"{where}: step 1 has no teacher note")
            last = notes[-1]
            self.assertTrue(
                last.startswith("Teacher note: Ask this one question and wait"),
                f"{where}: step 1 must end with the understanding question note",
            )
            self.assertTrue(
                "unlock_code" in last or "check_answer" in last,
                f"{where}: the question note must name unlock_code (or the older check_answer)",
            )
            self.assertEqual(step1.rstrip().splitlines()[-1], last, f"{where}: nothing may follow the question note")
            self.assertEqual(
                sum(1 for x in notes if x.startswith("Teacher note: Ask this one question and wait")),
                1,
                f"{where}: only ONE understanding question",
            )


if __name__ == "__main__":
    unittest.main()
