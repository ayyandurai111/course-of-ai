# mcp_server.py  (Lesson 5: the same shop tools, offered by an MCP server)
# Start it by hand with: python -m codemode.mcp_server
# These tools answer with JSON text, so any MCP client can read them.
import json

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

from codemode import tools

mcp = MCPServer("codemode-shop")


def as_json(fn, *args):
    """Run a shop tool. A ValueError carries a hint for the model, so we pass it on as a ToolError."""
    try:
        return json.dumps(fn(*args))
    except ValueError as e:
        raise ToolError(str(e)) from None


@mcp.tool()
def list_orders(page: int = 1) -> str:
    """List orders, 20 per page. Returns JSON: {"page", "pages", "orders": [...]}. Each order has id, customer_id, status, created, items, total, note."""
    return as_json(tools.list_orders, page)


@mcp.tool()
def get_order(order_id: int) -> str:
    """Get one order by its id. Returns JSON."""
    return as_json(tools.get_order, order_id)


@mcp.tool()
def list_customers(page: int = 1) -> str:
    """List customers, 20 per page. Returns JSON: {"page", "pages", "customers": [...]}. Each has id, name, email, city, joined."""
    return as_json(tools.list_customers, page)


@mcp.tool()
def get_customer(customer_id: int) -> str:
    """Get one customer by id. Returns JSON: id, name, email, city, joined."""
    return as_json(tools.get_customer, customer_id)


@mcp.tool()
def list_products() -> str:
    """List all products. Returns a JSON list of id, name, price."""
    return as_json(tools.list_products)


@mcp.tool()
def get_product(product_id: int) -> str:
    """Get one product by id. Returns JSON: id, name, price."""
    return as_json(tools.get_product, product_id)


if __name__ == "__main__":
    mcp.run()
