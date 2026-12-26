# test_guard.py: the gate in front of tools that change things. No model and no key are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import unittest

from codemode import approval, discovery, guarded, sandbox, shop, tools_write


class GuardTests(unittest.TestCase):
    def setUp(self):
        self.order = min(o for o, d in shop.ORDERS.items() if d["status"] == "delivered")
        self.status = shop.ORDERS[self.order]["status"]
        tools_write.OUTBOX.clear()

    def tearDown(self):
        shop.ORDERS[self.order]["status"] = self.status

    def reg(self, approver, **kw):
        audit = kw.setdefault("audit", [])
        return guarded.add_write_tools(discovery.full_registry(), approver, **kw), audit

    def test_a_denied_change_does_not_happen(self):
        reg, audit = self.reg(approval.deny_all)
        code = f"try:\n    refund_order({self.order}, 'test')\nexcept Exception as e:\n    print(e)"
        r = sandbox.run(code, reg.functions())
        self.assertIn("Denied", r.output)
        self.assertEqual(shop.ORDERS[self.order]["status"], "delivered")
        self.assertEqual(audit[0][2], "denied")

    def test_an_approved_change_happens_and_is_recorded(self):
        reg, audit = self.reg(approval.allow_all)
        r = sandbox.run(f"print(refund_order({self.order}, 'test'))", reg.functions())
        self.assertIn("refunded", r.output)
        self.assertEqual(shop.ORDERS[self.order]["status"], "refunded")
        self.assertEqual(audit, [("refund_order", {"order_id": self.order, "reason": "test"}, "approved")])

    def test_the_person_sees_the_real_arguments(self):
        seen = []
        reg, _ = self.reg(lambda name, args: seen.append((name, args)) or False)
        sandbox.run("try:\n    send_email('a@b.c', 'Hi', 'Hello')\nexcept Exception:\n    pass", reg.functions())
        self.assertEqual(seen, [("send_email", {"to": "a@b.c", "subject": "Hi", "body": "Hello"})])

    def test_there_is_a_limit_even_when_a_person_says_yes(self):
        reg, audit = self.reg(approval.allow_all, max_writes=2)
        code = "for i in range(4):\n    try:\n        send_email('a@b.c', 'Hi', str(i))\n    except Exception as e:\n        print(e)"
        r = sandbox.run(code, reg.functions())
        self.assertEqual(len(tools_write.OUTBOX), 2)
        self.assertIn("Limit reached", r.output)

    def test_read_tools_never_ask(self):
        reg, audit = self.reg(approval.deny_all)
        r = sandbox.run("print(get_customer(100)['id'])", reg.functions())
        self.assertEqual(r.output.strip(), "100")
        self.assertEqual(audit, [])

    def test_the_manual_marks_write_tools(self):
        reg, _ = self.reg(approval.deny_all)
        self.assertIn("def refund_order(order_id: int, reason: str)", reg.manual())
        self.assertIn("a person must approve", reg.manual())

    def test_waiting_for_a_person_does_not_use_up_the_time_limit(self):
        import time
        slow = lambda name, args: time.sleep(1.5) or True  # noqa: E731  (a person who takes a while)
        reg, _ = self.reg(slow)
        r = sandbox.run("print(send_email('a@b.c', 'Hi', 'Hello')['sent_to'])", reg.functions(), timeout=1)
        self.assertTrue(r.ok, r.output)
        self.assertIn("a@b.c", r.output)


if __name__ == "__main__":
    unittest.main()
