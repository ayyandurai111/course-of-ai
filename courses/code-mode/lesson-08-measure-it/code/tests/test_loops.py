# test_loops.py: both loops, with a FAKE model that gives scripted answers. No key and no internet are needed.
# This is how you test a harness: the model is the one part you cannot control, so you replace it.
# Run from your project folder with:  python -m unittest discover -s tests
import json
import os
import unittest
from types import SimpleNamespace as NS

os.environ.setdefault("NVIDIA_API_KEY", "fake-key-for-tests")  # the modules need a key to load; no call is made

from codemode import approval, code_mode, direct_loop, discovery, llm, tasks
from codemode.meter import Meter


def reply(content=None, calls=(), prompt=100, completion=10):
    tool_calls = [
        NS(id=f"c{i}", function=NS(name=name, arguments=json.dumps(args))) for i, (name, args) in enumerate(calls)
    ] or None
    return NS(choices=[NS(message=NS(content=content, tool_calls=tool_calls))],
              usage=NS(prompt_tokens=prompt, completion_tokens=completion))


class FakeClient:
    """Looks like the OpenAI client, but answers from a list and remembers what it was sent."""

    def __init__(self, script):
        self.script, self.sent = list(script), []
        self.chat = NS(completions=NS(create=self.create))

    def create(self, **kwargs):
        self.sent.append({**kwargs, "messages": list(kwargs["messages"])})  # a copy: the loop keeps adding to its list
        return self.script.pop(0)


class LoopTests(unittest.TestCase):
    def setUp(self):
        self.real = llm.client

    def tearDown(self):
        llm.client = self.real

    def test_code_mode_runs_the_code_and_returns_the_answer(self):
        code = "print(len(list_orders(1)['orders']))"
        llm.client = FakeClient([reply(calls=[("execute_code", {"code": code})]), reply("There are 20.")])
        meter, trace = Meter(), []
        answer = code_mode.run_code_mode("How many on page 1?", meter, verbose=False, registry=discovery.full_registry(), trace=trace)
        self.assertEqual(answer, "There are 20.")
        self.assertEqual((meter.rounds, meter.tool_calls, meter.prompt_tokens), (2, 1, 200))
        self.assertEqual(trace[0]["output"].strip(), "20")
        # the second call to the model carries the printed result, not the 20 orders
        self.assertIn("20", llm.client.sent[1]["messages"][-1]["content"])
        self.assertLess(len(llm.client.sent[1]["messages"][-1]["content"]), 50)

    def test_code_mode_hands_a_code_error_back_to_the_model(self):
        llm.client = FakeClient([reply(calls=[("execute_code", {"code": "print(1/0)"})]), reply("done")])
        code_mode.run_code_mode("x", verbose=False, registry=discovery.full_registry())
        self.assertIn("ZeroDivisionError", llm.client.sent[1]["messages"][-1]["content"])

    def test_direct_mode_sends_every_result_back(self):
        script = [reply(calls=[("list_orders", {"page": 1})]), reply(calls=[("get_customer", {"customer_id": 100})]), reply("ok")]
        llm.client = FakeClient(script)
        meter = Meter()
        self.assertEqual(direct_loop.run_direct("x", meter, verbose=False), "ok")
        self.assertEqual((meter.rounds, meter.tool_calls), (3, 2))
        last = llm.client.sent[2]["messages"]
        self.assertEqual([m["role"] for m in last], ["user", "assistant", "tool", "assistant", "tool"])
        self.assertGreater(len(last[2]["content"]), 3000)  # the whole first page is in the conversation now

    def test_a_denied_write_in_a_full_run(self):
        code = "refund_order(5000, 'test')"
        llm.client = FakeClient([reply(calls=[("execute_code", {"code": code})]), reply("I could not refund it.")])
        audit = []
        code_mode.run_code_mode("refund 5000", verbose=False, registry=discovery.full_registry(), approver=approval.deny_all, audit=audit)
        self.assertEqual(audit[0][2], "denied")
        self.assertIn("Denied", llm.client.sent[1]["messages"][-1]["content"])


if __name__ == "__main__":
    unittest.main()
