# test_discovery.py: tool discovery and output limits. No model and no key are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import unittest

from codemode import discovery, sandbox


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.reg = discovery.full_registry()
        self.lean = discovery.add_discovery(self.reg)

    def test_there_are_fourteen_tools(self):
        self.assertEqual(len(self.reg.tools), 14)

    def test_search_finds_the_right_tool(self):
        names = [t["name"] for t in self.lean.tools["search_tools"].fn("stock")]
        self.assertIn("get_stock", names)

    def test_describe_gives_the_signature(self):
        text = self.lean.tools["describe_tool"].fn("get_stock")
        self.assertIn("def get_stock(product_id: int)", text)

    def test_a_wrong_name_gives_a_hint(self):
        with self.assertRaises(ValueError) as e:
            self.lean.tools["describe_tool"].fn("nope")
        self.assertIn("search_tools", str(e.exception))

    def test_code_can_discover_then_call(self):
        code = (
            "found = search_tools('shipping')\n"
            "print(found[0]['name'])\n"
            "print(get_shipping(5000)['carrier'] in ('FastShip', 'PostOne', 'BlueVan'))"
        )
        r = sandbox.run(code, self.lean.functions())
        self.assertTrue(r.ok, r.output)
        self.assertIn("get_shipping", r.output)
        self.assertIn("True", r.output)

    def test_lean_manual_is_much_shorter_than_the_full_manual(self):
        self.assertLess(len(discovery.lean_manual(self.lean)), len(self.reg.manual()) / 2)

    def test_big_results_stay_in_the_sandbox(self):
        code = "orders = [o for p in range(1, 7) for o in list_orders(p)['orders']]\nprint(len(orders))"
        r = sandbox.run(code, self.reg.functions())
        self.assertEqual(r.output.strip(), "120")  # 120 orders were read; only this one line reaches the model


if __name__ == "__main__":
    unittest.main()
