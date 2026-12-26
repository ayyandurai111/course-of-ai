# test_portable.py: portability checks and the capability filter. No key and no internet are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")

from skillkit import catalog, config, portable, skill_agent
from skillkit.capabilities import Capabilities, tools_for
from skillkit.loader import SkillLibrary
from skillkit.parser import load_skill

REAL = config.ROOT / "skills" / "expense-report"
STRICT = config.ROOT / "examples" / "portability" / "expense-strict"


def temp_skill(body, extra=""):
    d = Path(tempfile.mkdtemp()) / "t"
    d.mkdir()
    (d / "SKILL.md").write_text(f"---\nname: t\ndescription: A test skill. Use when testing.\n{extra}---\n{body}", encoding="utf-8")
    return d


class NeedsTests(unittest.TestCase):
    def test_needs_are_detected(self):
        self.assertEqual(portable.needs(load_skill(REAL)), {"read_files", "run_scripts"})
        self.assertEqual(portable.needs(load_skill(config.ROOT / "skills" / "meeting-notes")), set())
        self.assertIn("mcp", portable.needs(load_skill(temp_skill("Call the MCP server."))))

    def test_the_strict_skill_is_not_portable(self):
        text = " ".join(str(f) for f in portable.report(STRICT))
        self.assertIn("no fallback", text)
        self.assertIn("does not say so", text)

    def test_the_real_skill_has_no_warnings(self):
        self.assertEqual([f for f in portable.report(REAL) if f.level == "warn"], [])

    def test_client_tool_names_and_computer_paths_are_flagged(self):
        text = " ".join(str(f) for f in portable.report(temp_skill("Use WebFetch on /Users/me/file.txt")))
        self.assertIn("WebFetch", text)
        self.assertIn("path from one computer", text)


class FitTests(unittest.TestCase):
    def test_a_missing_ability_fails_or_degrades(self):
        no_scripts = Capabilities(run_scripts=False)
        self.assertTrue(portable.fit(STRICT, no_scripts)[0].startswith("will fail"))
        self.assertTrue(portable.fit(REAL, no_scripts)[0].startswith("degrades"))
        self.assertEqual(portable.fit(REAL, Capabilities()), [])


class AgentToolsTests(unittest.TestCase):
    def test_the_model_only_gets_tools_the_agent_can_use(self):
        names = lambda caps: [t["function"]["name"] for t in tools_for(skill_agent.TOOLS, caps)]  # noqa: E731
        self.assertEqual(names(Capabilities()), ["load_skill", "read_resource", "run_script"])
        self.assertEqual(names(Capabilities(run_scripts=False)), ["load_skill", "read_resource"])
        self.assertEqual(names(Capabilities(read_files=False, run_scripts=False)), ["load_skill"])

    def test_the_agent_loop_sends_the_filtered_tools(self):
        sent = []
        client = NS(chat=NS(completions=NS(create=lambda **kw: sent.append(kw) or NS(
            choices=[NS(message=NS(content="done", tool_calls=None))], usage=NS(prompt_tokens=1, completion_tokens=1)))))
        skill_agent.run_agent("x", SkillLibrary(catalog.discover()[0]), client=client, capabilities=Capabilities(run_scripts=False), verbose=False)
        self.assertNotIn("run_script", [t["function"]["name"] for t in sent[0]["tools"]])


if __name__ == "__main__":
    unittest.main()
