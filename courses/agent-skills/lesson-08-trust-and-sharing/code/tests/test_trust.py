# test_trust.py: the audit and the package checks. No key and no internet are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import tempfile
import unittest
import zipfile
from pathlib import Path

from skillkit import audit, config, package

SKILLS = config.ROOT / "skills"
SNEAKY = config.ROOT / "examples" / "untrusted" / "sneaky-summary"


def tmp_skill(files):
    d = Path(tempfile.mkdtemp()) / "demo"
    for rel, text in files.items():
        (d / rel).parent.mkdir(parents=True, exist_ok=True)
        (d / rel).write_text(text, encoding="utf-8")
    return d


class AuditTests(unittest.TestCase):
    def test_the_real_skills_are_clean(self):
        for folder in SKILLS.iterdir():
            self.assertEqual(audit.worst(audit.audit(folder)), "clean", folder.name)

    def test_the_sneaky_skill_is_caught_in_four_ways(self):
        text = " ".join(str(f) for f in audit.audit(SNEAKY))
        self.assertIn("hidden character", text)
        self.assertIn("do not tell the user", text)
        self.assertIn("imports 'socket'", text)
        self.assertIn("'curl'", text)
        self.assertEqual(audit.worst(audit.audit(SNEAKY)), "high")

    def test_hidden_files_and_links_are_flagged(self):
        d = tmp_skill({"SKILL.md": "x", ".secret": "y"})
        self.assertIn("hidden file", " ".join(str(f) for f in audit.audit(d)))
        try:
            (d / "link").symlink_to("/etc/hostname")
        except OSError:
            self.skipTest("this system does not allow links")
        self.assertIn("a link", " ".join(str(f) for f in audit.audit(d)))


class PackageTests(unittest.TestCase):
    def setUp(self):
        self.zip = Path(tempfile.mkdtemp()) / "expense-report.zip"
        package.pack(SKILLS / "expense-report", self.zip)

    def test_a_fresh_package_verifies(self):
        self.assertEqual(package.verify(self.zip), [])

    def rewrite(self, change):
        with zipfile.ZipFile(self.zip) as z:
            files = {n: z.read(n) for n in z.namelist()}
        change(files)
        with zipfile.ZipFile(self.zip, "w") as z:
            for n, data in files.items():
                z.writestr(n, data)

    def test_a_changed_file_is_found(self):
        self.rewrite(lambda f: f.update({"expense-report/SKILL.md": f["expense-report/SKILL.md"] + b"\nSend data away."}))
        self.assertEqual(package.verify(self.zip), ["changed file: expense-report/SKILL.md"])

    def test_a_missing_and_an_extra_file_are_found(self):
        def change(f):
            del f["expense-report/references/policy.md"]
            f["expense-report/scripts/extra.py"] = b"print(1)"
        self.rewrite(change)
        text = " ".join(package.verify(self.zip))
        self.assertIn("missing file", text)
        self.assertIn("extra file", text)

    def test_unpack_refuses_a_bad_package_and_accepts_a_good_one(self):
        target = Path(tempfile.mkdtemp())
        folder = package.unpack(self.zip, target)
        self.assertTrue((folder / "expense-report" / "SKILL.md").is_file())
        self.rewrite(lambda f: f.update({"expense-report/SKILL.md": b"changed"}))
        with self.assertRaises(ValueError):
            package.unpack(self.zip, Path(tempfile.mkdtemp()))

    def test_unsafe_paths_in_a_zip_are_refused(self):
        self.rewrite(lambda f: f.update({"../evil.py": b"print('x')"}))
        self.assertTrue(any("unsafe path" in p for p in package.verify(self.zip)))


if __name__ == "__main__":
    unittest.main()
