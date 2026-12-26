# test_sandbox.py: the walls of the sandbox. No model and no key are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import os
import unittest

from codemode import sandbox, tools


class SandboxTests(unittest.TestCase):
    def run_code(self, code, **kw):
        return sandbox.run(code, tools.FUNCTIONS, **kw)

    def test_normal_code_can_use_a_tool(self):
        r = self.run_code("print(get_customer(100)['name'])")
        self.assertTrue(r.ok)
        self.assertEqual(r.tool_calls, 1)
        self.assertIn(" ", r.output.strip())

    def test_a_tool_error_can_be_caught_by_the_code(self):
        r = self.run_code("try:\n    get_order(1)\nexcept Exception as e:\n    print('caught', e)")
        self.assertIn("caught", r.output)

    def test_your_secret_is_not_visible(self):
        os.environ["SECRET_FOR_TEST"] = "hunter2"
        r = self.run_code("import os\nprint(os.environ)")
        self.assertIn("not allowed", r.output)
        self.assertNotIn("hunter2", r.output)

    def test_files_are_blocked_even_by_a_trick(self):
        # This trick reaches the real open() through a module. The audit hook still stops it.
        r = self.run_code("import collections\nb = collections._sys.modules['builtins']\nprint(b.open('/etc/hostname').read())")
        self.assertIn("blocked", r.output)

    def test_an_endless_loop_is_stopped(self):
        r = self.run_code("while True:\n    pass", timeout=1)
        self.assertFalse(r.ok)
        self.assertIn("stopped", r.output)

    def test_too_many_tool_calls_is_an_error_the_code_sees(self):
        r = self.run_code("for i in range(5):\n    list_products()", max_calls=3)
        self.assertIn("Too many tool calls", r.output)

    def test_long_output_is_cut(self):
        r = self.run_code("print('x' * 10000)")
        self.assertLess(len(r.output), 4200)
        self.assertIn("cut", r.output)


if __name__ == "__main__":
    unittest.main()
