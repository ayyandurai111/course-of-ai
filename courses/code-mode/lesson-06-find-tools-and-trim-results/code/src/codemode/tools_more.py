# tools_more.py  (Lesson 6: eight more shop tools, so there are fourteen in all)
# A real shop has many more tools than six. This file makes the list long enough to matter.
from codemode import shop
from codemode.tools import PAGE_SIZE, _page


def list_orders_by_status(status: str, page: int = 1) -> dict:
    """List orders that have one status (pending, shipped, delivered or cancelled), 20 per page."""
    if status not in ("pending", "shipped", "delivered", "cancelled"):
        raise ValueError("status must be pending, shipped, delivered or cancelled")
    pages, chunk = _page([o for _, o in sorted(shop.ORDERS.items()) if o["status"] == status], page)
    return {"status": status, "page": page, "pages": pages, "orders": chunk}


def get_orders_for_customer(customer_id: int) -> list:
    """All orders of one customer."""
    if customer_id not in shop.CUSTOMERS:
        raise ValueError(f"No customer {customer_id}. Customer ids start at 100.")
    return [o for _, o in sorted(shop.ORDERS.items()) if o["customer_id"] == customer_id]


def count_orders() -> dict:
    """The number of orders for each status."""
    counts = {}
    for o in shop.ORDERS.values():
        counts[o["status"]] = counts.get(o["status"], 0) + 1
    return counts


def list_cities() -> list:
    """The names of the cities where customers live."""
    return sorted({c["city"] for c in shop.CUSTOMERS.values()})


def get_stock(product_id: int) -> dict:
    """How many units of one product are in stock."""
    if product_id not in shop.STOCK:
        raise ValueError(f"No product {product_id}. Use list_products to see the ids.")
    return {"product_id": product_id, "in_stock": shop.STOCK[product_id]}


def get_shipping(order_id: int) -> dict:
    """Carrier and tracking code of one order."""
    if order_id not in shop.SHIPPING:
        raise ValueError(f"No order {order_id}. Order ids start at 5000.")
    return shop.SHIPPING[order_id]


def get_reviews(product_id: int) -> list:
    """Customer reviews of one product: stars (1 to 5) and text."""
    if product_id not in shop.REVIEWS:
        raise ValueError(f"No product {product_id}. Use list_products to see the ids.")
    return shop.REVIEWS[product_id]


def search_customers(text: str) -> list:
    """Customers whose name or city contains some text (not case sensitive)."""
    t = text.lower()
    return [c for _, c in sorted(shop.CUSTOMERS.items()) if t in c["name"].lower() or t in c["city"].lower()]


EXTRA_FUNCTIONS = [
    list_orders_by_status, get_orders_for_customer, count_orders, list_cities,
    get_stock, get_shipping, get_reviews, search_customers,
]
