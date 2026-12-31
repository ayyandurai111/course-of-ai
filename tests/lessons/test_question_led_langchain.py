# Runs every sample of the LangChain lessons against stand_in.py, a local stand-in for NVIDIA's API: the Problem
# script and the Code script. The outputs must be
# exactly what the lesson says. No key or network is used, so this does not show what a real model says.
# The samples need the packages the lessons name:
#   pip install "langchain[mcp]" langchain-openai langchain-text-splitters numpy deepagents
import glob
import importlib.util
import json
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stand_in  # noqa: E402  (local stand-in for NVIDIA's API)

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "courses", "langchain")
REPLIES = os.path.join(os.path.dirname(__file__), "replies", "langchain")
STAGES = ["Problem", "Concept", "Code", "Wrap"]
NEEDED = ("openai", "langchain", "langchain_openai", "langchain_text_splitters", "numpy", "deepagents", "fastmcp")
MISSING = [m for m in NEEDED if importlib.util.find_spec(m) is None]



def blocks(language, text):
    return re.findall(rf"^```{language}\n(.*?)\n```$", text, re.M | re.S)


def printed(code, replies):
    """What the learner sees: the printed text, or the error line if the sample crashes."""
    try:
        return stand_in.run(code, replies)
    except AssertionError as failure:
        errors = [line for line in str(failure).splitlines() if re.match(r"[\w.]+Error:", line)]
        if not errors or "no scripted reply" in str(failure):
            raise
        return errors[-1]


def stripped(text):
    return "\n".join(line.rstrip() for line in text.rstrip().splitlines())


@unittest.skipIf(MISSING, f"not installed: {', '.join(MISSING)}")
class LangChainSamples(unittest.TestCase):
    def check(self, code, replies, expected, where):
        with self.subTest(where):
            self.assertEqual(stripped(printed(code, replies)), stripped(expected))

    def test_every_sample_prints_what_the_lesson_says(self):
        paths = sorted(glob.glob(os.path.join(ROOT, "lesson-*", "lesson.md")))
        self.assertEqual(len(paths), 23)
        for number, path in enumerate(paths, 1):
            name = os.path.basename(os.path.dirname(path))
            with open(path, encoding="utf8") as f:
                text = f.read().replace("\r\n", "\n")
            if "\nFormat: overview\n" in text:
                continue
            with open(os.path.join(REPLIES, name + ".json"), encoding="utf8") as f:
                replies = json.load(f)
            parts = re.split(r"^## (Problem|Concept|Code|Wrap)$", text, flags=re.M)
            self.assertEqual(parts[1::2], STAGES, name)
            stage = dict(zip(parts[1::2], parts[2::2]))

            self.check(blocks("python", stage["Problem"])[0], [], blocks("text", stage["Problem"])[0], name + " problem")
            self.check(blocks("python", stage["Code"])[0], replies["code"], blocks("text", stage["Code"])[0],
                       name + " code")



if __name__ == "__main__":
    unittest.main()
