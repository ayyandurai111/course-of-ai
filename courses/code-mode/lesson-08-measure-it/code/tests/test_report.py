# test_report.py: the answers, the router and the report. No model and no key are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import os
import unittest

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")  # the agent module needs a key to load; no call is made

from codemode import agent, discovery, registry, report, tasks


class TaskTests(unittest.TestCase):
    def test_the_right_answer_passes_and_a_wrong_one_fails(self):
        task = tasks.TASKS[1]  # best-city
        right = f"The best city is {task['expected'][0]} with {int(task['expected'][1]):,}."
        self.assertTrue(tasks.is_correct(task, right))
        self.assertFalse(tasks.is_correct(task, "I could not find it."))
        self.assertFalse(tasks.is_correct(task, ""))

    def test_every_task_has_something_to_check(self):
        for t in tasks.TASKS:
            self.assertTrue(t["expected"], t["id"])


class RouterTests(unittest.TestCase):
    def test_few_tools_go_direct_and_many_go_code(self):
        small = registry.Registry(list(discovery.full_registry().tools.values())[:2])
        self.assertEqual(agent.choose_mode(small), "direct")
        self.assertEqual(agent.choose_mode(discovery.full_registry()), "code")


class ReportTests(unittest.TestCase):
    ROWS = [
        {"task": "a", "mode": "direct", "correct": "yes", "rounds": 8, "tool_calls": 7, "tokens_sent": 40000, "tokens_written": 300, "seconds": "20.0"},
        {"task": "a", "mode": "code", "correct": "yes", "rounds": 3, "tool_calls": 9, "tokens_sent": 5000, "tokens_written": 500, "seconds": "8.0"},
        {"task": "b", "mode": "code", "correct": "no", "rounds": 2, "tool_calls": 3, "tokens_sent": 3000, "tokens_written": 200, "seconds": "6.0"},
    ]

    def test_table_has_one_line_per_run_plus_a_header(self):
        self.assertEqual(len(report.table(self.ROWS).splitlines()), 4)

    def test_summary_counts_right_answers_per_mode(self):
        text = report.summary(self.ROWS)
        self.assertIn("direct  right 1 of 1", text)
        self.assertIn("code    right 1 of 2", text)
        self.assertIn("4,000", text)  # average tokens sent for code: (5000 + 3000) / 2


if __name__ == "__main__":
    unittest.main()
