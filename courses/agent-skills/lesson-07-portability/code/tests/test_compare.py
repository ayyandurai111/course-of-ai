# test_compare.py: scoring and comparing, with a FAKE model. No key and no internet are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import json
import os
import unittest
from types import SimpleNamespace as NS

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")

from skillkit import catalog, compare, config, models
from skillkit.loader import SkillLibrary


def reply(content=None, calls=()):
    tc = [NS(id=f"c{i}", function=NS(name=n, arguments=json.dumps(a))) for i, (n, a) in enumerate(calls)] or None
    return NS(choices=[NS(message=NS(content=content, tool_calls=tc))], usage=NS(prompt_tokens=10, completion_tokens=2))


class ScoreTests(unittest.TestCase):
    TASK = {"id": "t", "expect_skill": "expense-report", "expect_script": True, "expect_text": ["473.50"]}

    def test_a_good_run_scores_yes_everywhere(self):
        trace = [{"tool": "load_skill", "args": {"name": "expense-report"}, "ok": True}, {"tool": "run_script", "args": {}, "ok": True}]
        self.assertTrue(compare.check_run(self.TASK, "Overall: 473.50", trace)["all"])

    def test_each_part_is_scored_alone(self):
        r = compare.check_run(self.TASK, "I guess 470", [])
        self.assertEqual((r["skill"], r["script"], r["answer"]), (False, False, False))
        r = compare.check_run(self.TASK, "473.50", [{"tool": "load_skill", "args": {"name": "expense-report"}, "ok": True}])
        self.assertEqual((r["skill"], r["script"], r["answer"]), (True, False, True))

    def test_no_skill_tasks_must_not_load_one(self):
        task = {"expect_skill": "none", "expect_script": False, "expect_text": ["Paris"]}
        self.assertTrue(compare.check_run(task, "Paris", [])["all"])
        self.assertFalse(compare.check_run(task, "Paris", [{"tool": "load_skill", "args": {"name": "x"}, "ok": True}])["skill"])


class CompareTests(unittest.TestCase):
    def test_trigger_scores_are_kept_for_each_model(self):
        answers = {"good-model": ["meeting-notes", "none"], "weak-model": ["none", "none"]}

        def create(**kw):
            return NS(choices=[NS(message=NS(content=answers[kw["model"]].pop(0)))])

        cases = [{"request": "a", "expect": "meeting-notes"}, {"request": "b", "expect": "none"}]
        out = compare.trigger_scores(["good-model", "weak-model"], catalog.discover()[0], cases, client=NS(chat=NS(completions=NS(create=create))))
        self.assertEqual((out["good-model"]["right"], out["weak-model"]["right"]), (2, 1))
        self.assertEqual(out["weak-model"]["misses"][0]["expected"], "meeting-notes")

    def test_one_failing_model_does_not_lose_the_others(self):
        def create(**kw):
            if kw["model"] == "broken":
                raise RuntimeError("model not found")
            return reply("Paris")

        task = {"id": "no-skill", "goal": "capital?", "expect_skill": "none", "expect_script": False, "expect_text": ["Paris"]}
        out = compare.agent_checks(["broken", "fine"], SkillLibrary(catalog.discover()[0]), [task], client=NS(chat=NS(completions=NS(create=create))))
        self.assertIn("model not found", out["broken"]["no-skill"]["error"])
        self.assertTrue(out["fine"]["no-skill"]["all"])

    def test_files_are_expanded_into_the_goal(self):
        text = compare.expand_goal("Notes:\n{file:samples/standup.txt}")
        self.assertIn("Priya", text)

    def test_the_task_file_matches_real_skills(self):
        names = {s.meta["name"] for s in catalog.discover()[0]} | {"none"}
        for t in json.loads((config.ROOT / "evals" / "tasks.json").read_text(encoding="utf-8")):
            self.assertIn(t["expect_skill"], names)

    def test_models_can_be_set_in_the_environment(self):
        os.environ["SKILLKIT_MODELS"] = "a/one, b/two"
        try:
            self.assertEqual(models.get_models(), ["a/one", "b/two"])
        finally:
            del os.environ["SKILLKIT_MODELS"]
        self.assertEqual(len(models.get_models()), 2)


if __name__ == "__main__":
    unittest.main()
