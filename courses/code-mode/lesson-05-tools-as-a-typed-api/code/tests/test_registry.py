# test_registry.py: the manual, the schema and the MCP bridge. No model and no key are needed.
# Run from your project folder with:  python -m unittest discover -s tests
import asyncio
import unittest

from mcp import Client

from codemode import mcp_bridge, registry, sandbox


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.reg = registry.shop_registry()

    def test_manual_has_a_signature_for_every_tool(self):
        manual = self.reg.manual()
        self.assertIn("def list_orders(page: int = 1) -> dict:", manual)
        self.assertIn("def get_customer(customer_id: int) -> dict:", manual)
        self.assertIn("def list_products() -> list:", manual)

    def test_schema_marks_required_arguments(self):
        schema = {t["function"]["name"]: t["function"]["parameters"] for t in self.reg.openai_tools()}
        self.assertEqual(schema["get_order"]["required"], ["order_id"])
        self.assertEqual(schema["list_orders"]["required"], [])
        self.assertEqual(schema["list_orders"]["properties"]["page"], {"type": "integer"})

    def test_duplicate_names_are_refused(self):
        with self.assertRaises(ValueError):
            self.reg.add(self.reg.tools["get_order"])


class McpBridgeTests(unittest.TestCase):
    def test_tools_from_an_mcp_server_work_inside_the_sandbox(self):
        async def go():
            async with Client(mcp_bridge.server_params()) as client:
                reg = await mcp_bridge.registry_from_mcp(client, asyncio.get_running_loop())
                self.assertIn("get_customer", reg.tools)
                self.assertIn("def get_customer(customer_id: int)", reg.manual())
                code = "print(get_customer(100)['name'], len(list_orders(1)['orders']))"
                return await asyncio.to_thread(sandbox.run, code, reg.functions())

        result = asyncio.run(go())
        self.assertTrue(result.ok, result.output)
        self.assertEqual(result.tool_calls, 2)
        self.assertTrue(result.output.strip().endswith(" 20"), result.output)


if __name__ == "__main__":
    unittest.main()
