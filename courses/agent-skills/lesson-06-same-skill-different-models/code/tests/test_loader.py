# test_loader.py: the walls of the loader, and the skill agent loop with a FAKE model. No key and no internet are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import json
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")

from skillkit import catalog, loader, skill_agent
from skillkit.loader import SkillError, SkillLibrary


def library():
    return SkillLibrary(catalog.discover()[0])


def temp_skill(script_text):
    d = Path(tempfile.mkdtemp()) / "tmp-skill"
    (d / "scripts").mkdir(parents=True)
    (d / "SKILL.md").write_text("---\nname: tmp-skill\ndescription: A test skill. Use when testing.\n---\nbody\n", encoding="utf-8")
    (d / "scripts" / "go.py").write_text(script_text, encoding="utf-8")
    from skillkit.parser import load_skill
    return SkillLibrary([load_skill(d)])


class LevelTests(unittest.TestCase):
    def test_level_1_has_no_body(self):
        self.assertNotIn("Gotchas", library().catalog())

    def test_level_2_has_the_body_and_the_file_list(self):
        text = library().activate("expense-report")
        self.assertIn("Gotchas", text)
        self.assertIn("references/policy.md", text)
        self.assertIn("scripts/total.py", text)

    def test_level_3_reads_a_file_and_runs_a_script(self):
        lib = library()
        self.assertIn("Meals", lib.read_resource("expense-report", "references/policy.md"))
        out = lib.run_script("expense-report", "scripts/total.py", ["samples/expenses.csv"])
        self.assertIn("lodging: 240.00", out)
        self.assertIn("overall: 473.50 (9 items)", out)


class WallTests(unittest.TestCase):
    def test_paths_outside_the_skill_are_refused(self):
        lib = library()
        for bad in ("../../pyproject.toml", "/etc/passwd", "references/../../../pyproject.toml"):
            with self.assertRaises(SkillError, msg=bad):
                lib.read_resource("expense-report", bad)

    def test_only_scripts_in_the_scripts_folder_run(self):
        lib = library()
        for bad in ("SKILL.md", "references/policy.md", "../meeting-notes/SKILL.md"):
            with self.assertRaises(SkillError, msg=bad):
                lib.run_script("expense-report", bad)

    def test_script_arguments_must_stay_in_the_project(self):
        with self.assertRaises(SkillError):
            library().run_script("expense-report", "scripts/total.py", ["/etc/passwd"])
        with self.assertRaises(SkillError):
            library().run_script("expense-report", "scripts/total.py", ["../secret.csv"])

    def test_a_script_does_not_see_your_secrets(self):
        os.environ["SKILLKIT_TEST_SECRET"] = "hunter2"
        out = temp_skill("import os\nprint('secret:', os.environ.get('SKILLKIT_TEST_SECRET'))").run_script("tmp-skill", "scripts/go.py")
        self.assertEqual(out, "secret: None")

    def test_a_slow_script_is_stopped_and_long_output_is_cut(self):
        old = loader.SCRIPT_TIMEOUT
        loader.SCRIPT_TIMEOUT = 1
        try:
            with self.assertRaises(SkillError):
                temp_skill("import time\ntime.sleep(5)").run_script("tmp-skill", "scripts/go.py")
        finally:
            loader.SCRIPT_TIMEOUT = old
        out = temp_skill("print('x' * 5000)").run_script("tmp-skill", "scripts/go.py")
        self.assertIn("cut", out)

    def test_unknown_skill_names_help_the_model(self):
        with self.assertRaises(SkillError) as e:
            library().activate("nope")
        self.assertIn("expense-report", str(e.exception))


def reply(content=None, calls=()):
    tc = [NS(id=f"c{i}", function=NS(name=n, arguments=json.dumps(a))) for i, (n, a) in enumerate(calls)] or None
    return NS(choices=[NS(message=NS(content=content, tool_calls=tc))], usage=NS(prompt_tokens=50, completion_tokens=5))


class AgentLoopTests(unittest.TestCase):
    def test_the_levels_are_used_in_order(self):
        script = [
            reply(calls=[("load_skill", {"name": "expense-report"})]),
            reply(calls=[("run_script", {"name": "expense-report", "script": "scripts/total.py", "args": ["samples/expenses.csv"]})]),
            reply(calls=[("read_resource", {"name": "expense-report", "path": "references/policy.md"})]),
            reply("Report done."),
        ]
        sent = []

        def create(**kw):
            sent.append(list(kw["messages"]))
            return script.pop(0)

        trace = []
        answer = skill_agent.run_agent("expense report please", library(), client=NS(chat=NS(completions=NS(create=create))), trace=trace, verbose=False)
        self.assertEqual(answer, "Report done.")
        self.assertEqual([t["tool"] for t in trace], ["load_skill", "run_script", "read_resource"])
        self.assertNotIn("Gotchas", sent[0][0]["content"])      # level 2 was not in the first prompt
        self.assertIn("Gotchas", json.dumps(sent[1]))           # but it arrives after load_skill
        self.assertIn("overall: 473.50", json.dumps(sent[2]))   # and the script's numbers come back

    def test_an_error_goes_back_to_the_model(self):
        script = [reply(calls=[("read_resource", {"name": "expense-report", "path": "../../x"})]), reply("ok")]
        sent = []
        client = NS(chat=NS(completions=NS(create=lambda **kw: sent.append(list(kw["messages"])) or script.pop(0))))
        trace = []
        skill_agent.run_agent("x", library(), client=client, trace=trace, verbose=False)
        self.assertFalse(trace[0]["ok"])
        self.assertIn("outside the skill folder", sent[1][-1]["content"])


if __name__ == "__main__":
    unittest.main()
