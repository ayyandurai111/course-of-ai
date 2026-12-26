# test_trigger.py: the catalog and the trigger test, with a FAKE model. No key and no internet are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import json
import os
import unittest
from types import SimpleNamespace as NS

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")  # the llm module needs a key to load; no call is made

from skillkit import catalog, config, trigger


class FakeClient:
    def __init__(self, answers):
        self.answers, self.sent = list(answers), []
        self.chat = NS(completions=NS(create=self.create))

    def create(self, **kw):
        self.sent.append(kw)
        return NS(choices=[NS(message=NS(content=self.answers.pop(0)))])


class CatalogTests(unittest.TestCase):
    def test_discovers_the_real_skills_and_skips_broken_ones(self):
        skills, skipped = catalog.discover(config.SKILLS_DIR, config.ROOT / "examples" / "broken")
        names = {s.meta["name"] for s in skills}
        self.assertTrue({"meeting-notes", "expense-report", "release-notes"} <= names)
        self.assertIn("Bad_Skill", skipped)

    def test_the_catalog_has_names_and_descriptions_only(self):
        skills, _ = catalog.discover()
        text = catalog.catalog_text(skills)
        self.assertIn("<name>meeting-notes</name>", text)
        self.assertNotIn("# Meeting notes", text)  # the body is NOT in the catalog


class TriggerTests(unittest.TestCase):
    def setUp(self):
        self.skills, _ = catalog.discover()

    def test_answers_are_forgiving(self):
        for answer in ("meeting-notes", "  Meeting-Notes. ", "`meeting-notes`", "meeting-notes because it fits"):
            self.assertEqual(trigger.parse_choice(answer, self.skills), "meeting-notes", answer)

    def test_none_and_unknown_names_mean_no_skill(self):
        for answer in ("none", "None.", "no skill fits", "made-up-skill", ""):
            self.assertIsNone(trigger.parse_choice(answer, self.skills), answer)

    def test_the_model_sees_the_catalog_and_the_request(self):
        client = FakeClient(["release-notes"])
        got = trigger.choose_skill("write the changelog", self.skills, client=client)
        self.assertEqual(got, "release-notes")
        system = client.sent[0]["messages"][0]["content"]
        self.assertIn("<available_skills>", system)
        self.assertEqual(client.sent[0]["messages"][1]["content"], "write the changelog")


class EvalFileTests(unittest.TestCase):
    def test_every_expected_name_exists_or_is_none(self):
        names = {s.meta["name"] for s in catalog.discover()[0]} | {"none"}
        cases = json.loads((config.ROOT / "evals" / "triggers.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(cases), 8)
        for c in cases:
            self.assertIn(c["expect"], names)


if __name__ == "__main__":
    unittest.main()
