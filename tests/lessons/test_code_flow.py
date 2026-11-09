# Checks the code timing of every lesson in every course: teach, then code, then save progress.
#   - Step 1 never gets the code.
#   - The code is fetched with get_lesson_code(N) in step 2 (N is the lesson's own number).
#   - A lesson with 2 steps gets its code in the last step; a lesson with 3 or more steps gets it in step 2,
#     because a later step (Break it, the goal question ...) needs it.
#   - No later step asks for the code again, and every lesson has code files.
import os
import re
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "courses")


def lessons():
    for course in sorted(os.listdir(ROOT)):
        cdir = os.path.join(ROOT, course)
        if not os.path.isdir(cdir):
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
            self.assertNotIn("Call get_lesson_code", steps[0], f"{where}: step 1 must not get the code")
            self.assertNotIn("get_lesson_code(", steps[0], f"{where}: step 1 must not get the code")
            self.assertIn(f"get_lesson_code({n}", steps[1], f"{where}: step 2 must call get_lesson_code({n})")
            for i, s in enumerate(steps[2:], 3):
                self.assertNotIn("Call get_lesson_code", s, f"{where}: step {i} asks for the code again")
            code = os.path.join(ROOT, course, folder, "code")
            self.assertTrue(any(files for _, _, files in os.walk(code)), f"{where}: no code files")
        self.assertGreaterEqual(count, 44)


if __name__ == "__main__":
    unittest.main()
