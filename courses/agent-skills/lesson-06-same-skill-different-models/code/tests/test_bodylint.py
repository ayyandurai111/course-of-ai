# test_bodylint.py: the body checks and run_task, with a FAKE model. No key and no internet are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")

from skillkit import bodylint, config, run
from skillkit.parser import load_skill


def skill_with_body(body):
    d = Path(tempfile.mkdtemp()) / "demo"
    d.mkdir()
    (d / "SKILL.md").write_text(f"---\nname: demo\ndescription: Does a demo. Use when asked for a demo.\n---\n{body}", encoding="utf-8")
    return d


class LintTests(unittest.TestCase):
    def test_the_meeting_notes_skill_is_clean(self):
        self.assertEqual(bodylint.lint(config.ROOT / "skills" / "meeting-notes"), [])

    def test_a_weak_body_gets_hints(self):
        hints = bodylint.lint(skill_with_body("\nBe helpful and do good work as appropriate.\n"))
        text = " ".join(hints)
        for part in ("numbered steps", "Gotchas", "output format", "be helpful", "do good work"):
            self.assertIn(part, text)

    def test_a_long_body_is_flagged(self):
        hints = bodylint.lint(skill_with_body("\n1. step\n" + "line\n" * 600 + "Gotchas\n    format\n"))
        self.assertTrue(any("600" in h or "lines" in h for h in hints))


class RunTests(unittest.TestCase):
    def test_the_skill_body_goes_into_the_system_message_only_when_asked(self):
        sent = []
        fake = NS(chat=NS(completions=NS(create=lambda **kw: sent.append(kw) or NS(choices=[NS(message=NS(content="ok"))]))))
        skill = load_skill(config.ROOT / "skills" / "meeting-notes")
        run.run_task("task", None, client=fake)
        run.run_task("task", skill, client=fake)
        self.assertNotIn("Gotchas", sent[0]["messages"][0]["content"])
        self.assertIn("Gotchas", sent[1]["messages"][0]["content"])


if __name__ == "__main__":
    unittest.main()
