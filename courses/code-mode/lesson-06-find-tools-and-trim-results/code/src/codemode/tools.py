# tools.py: the shop tools. Each one is a plain Python function that returns plain data.
# The docstring is what the model reads to learn what the tool does, so write it for the model.
from codemode import shop

PAGE_SIZE = 20


def _page(items, page):
    pages = max(1, -(-len(items) // PAGE_SIZE))  # round up
    if page < 1 or page > pages:
        raise ValueError(f"page must be between 1 and {pages}")
    start = (page - 1) * PAGE_SIZE
    return pages, items[start:start + PAGE_SIZE]


def list_orders(page: int = 1) -> dict:
    """List orders, 20 per page, newest id last. Each order has id, customer_id, status, created, items, total, note."""
    pages, chunk = _page([shop.ORDERS[k] for k in sorted(shop.ORDERS)], page)
    return {"page": page, "pages": pages, "orders": chunk}


def get_order(order_id: int) -> dict:
    """Get one order by its id."""
    if order_id not in shop.ORDERS:
        raise ValueError(f"No order {order_id}. Order ids start at 5000. Use list_orders to see them.")
    return shop.ORDERS[order_id]


def list_customers(page: int = 1) -> dict:
    """List customers, 20 per page. Each customer has id, name, email, city, joined."""
    pages, chunk = _page([shop.CUSTOMERS[k] for k in sorted(shop.CUSTOMERS)], page)
    return {"page": page, "pages": pages, "customers": chunk}


def get_customer(customer_id: int) -> dict:
    """Get one customer by id: id, name, email, city, joined."""
    if customer_id not in shop.CUSTOMERS:
        raise ValueError(f"No customer {customer_id}. Customer ids start at 100.")
    return shop.CUSTOMERS[customer_id]


def list_products() -> list:
    """List all products: id, name, price."""
    return [shop.PRODUCTS[k] for k in sorted(shop.PRODUCTS)]


def get_product(product_id: int) -> dict:
    """Get one product by id: id, name, price."""
    if product_id not in shop.PRODUCTS:
        raise ValueError(f"No product {product_id}. Use list_products to see the ids.")
    return shop.PRODUCTS[product_id]


FUNCTIONS = {
    f.__name__: f for f in (list_orders, get_order, list_customers, get_customer, list_products, get_product)
}


def _schema(name, description, properties, required):
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {"type": "object", "properties": properties, "required": required},
        },
    }


_PAGE = {"page": {"type": "integer", "description": "Page number, starting at 1"}}

# The same six tools, written out by hand for the model. (Lesson 5 shows how to stop writing them twice.)
TOOL_SCHEMAS = [
    _schema("list_orders", list_orders.__doc__, _PAGE, []),
    _schema("get_order", get_order.__doc__, {"order_id": {"type": "integer"}}, ["order_id"]),
    _schema("list_customers", list_customers.__doc__, _PAGE, []),
    _schema("get_customer", get_customer.__doc__, {"customer_id": {"type": "integer"}}, ["customer_id"]),
    _schema("list_products", list_products.__doc__, {}, []),
    _schema("get_product", get_product.__doc__, {"product_id": {"type": "integer"}}, ["product_id"]),
]
