# test_validate.py: the parser and the checker. No model and no key are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import tempfile
import unittest
from pathlib import Path

from skillkit import config, parser, validate

ROOT = config.ROOT


def make_skill(name, text, folder=None):
    tmp = tempfile.mkdtemp()
    d = Path(tmp) / (folder or name)
    d.mkdir()
    (d / "SKILL.md").write_text(text, encoding="utf-8")
    return d


GOOD = "---\nname: demo-skill\ndescription: Does a demo job. Use when the user asks for a demo of something.\n---\n\n# Demo\nSteps here.\n"


class ParserTests(unittest.TestCase):
    def test_reads_simple_fields_and_body(self):
        meta, body = parser.parse_text(GOOD)
        self.assertEqual(meta["name"], "demo-skill")
        self.assertTrue(body.startswith("# Demo"))

    def test_folded_text_becomes_one_line(self):
        meta, _ = parser.parse_text("---\nname: a\ndescription: >\n  first part\n  second part\n---\nbody")
        self.assertEqual(meta["description"], "first part second part")

    def test_metadata_map(self):
        meta, _ = parser.parse_text("---\nname: a\nmetadata:\n  author: me\n  version: \"1.0\"\n---\nx")
        self.assertEqual(meta["metadata"], {"author": "me", "version": "1.0"})

    def test_missing_markers_are_errors(self):
        with self.assertRaises(parser.ParseError):
            parser.parse_text("name: a\n")
        with self.assertRaises(parser.ParseError):
            parser.parse_text("---\nname: a\n")


class ValidateTests(unittest.TestCase):
    def test_a_good_skill_has_no_findings(self):
        self.assertEqual(validate.check(make_skill("demo-skill", GOOD)), [])

    def test_name_must_match_the_folder(self):
        f = validate.check(make_skill("demo-skill", GOOD, folder="other-name"))
        self.assertTrue(any("must match the folder" in x.message for x in f))

    def test_name_rules(self):
        for bad in ("Bad_Skill", "-lead", "double--hyphen", "trail-"):
            text = f"---\nname: {bad}\ndescription: Does a thing. Use when asked for the thing.\n---\nbody"
            f = validate.check(make_skill(bad, text))
            self.assertTrue(validate.has_errors(f), bad)

    def test_description_limits(self):
        long = "x" * 1025
        f = validate.check(make_skill("a", f"---\nname: a\ndescription: {long}\n---\nbody"))
        self.assertTrue(any("1024" in x.message for x in f))

    def test_allowed_tools_must_be_text(self):
        f = validate.check(make_skill("a", "---\nname: a\ndescription: Does a thing. Use when asked.\nallowed-tools: [Read, Bash]\n---\nbody"))
        self.assertTrue(any("not a list" in x.message for x in f))

    def test_unknown_field_is_only_a_warning(self):
        f = validate.check(make_skill("a", "---\nname: a\ndescription: Does a thing. Use when asked for the thing.\ncolour: red\n---\nbody"))
        self.assertEqual([x.level for x in f], ["warn"])

    def test_the_example_skills(self):
        self.assertEqual(validate.check(ROOT / "skills" / "meeting-notes"), [])
        for name in ("Bad_Skill", "no-description", "wrong-folder"):
            self.assertTrue(validate.has_errors(validate.check(ROOT / "examples" / "broken" / name)), name)


if __name__ == "__main__":
    unittest.main()
