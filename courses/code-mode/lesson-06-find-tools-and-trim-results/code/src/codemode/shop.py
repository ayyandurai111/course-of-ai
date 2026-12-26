# shop.py: a small pretend shop. The data is made by code with a fixed seed, so you and your teacher
# always see the same shop. Nothing here talks to the internet.
import random

_rng = random.Random(7)

CITIES = ["Northfield", "Eastport", "Lakeview", "Riverton", "Hillcrest", "Stonebridge"]
FIRST = ["Asha", "Ben", "Chen", "Dina", "Eli", "Farah", "Gita", "Hugo", "Isha", "Jon",
         "Kavi", "Lena", "Mateo", "Nia", "Omar", "Priya", "Quinn", "Ravi", "Sara", "Tomas"]
LAST = ["Adams", "Brooks", "Cole", "Diaz", "Evans", "Fox", "Gupta", "Hale"]

# (name, price). The price is a whole number, so every total is a whole number too.
PRODUCT_LIST = [
    ("Desk Lamp", 30), ("Notebook", 5), ("Water Bottle", 12), ("Backpack", 45), ("Headphones", 80),
    ("Phone Stand", 15), ("Mouse Pad", 8), ("Webcam", 60), ("Keyboard", 55), ("Charger", 20),
]
PRODUCTS = {i + 1: {"id": i + 1, "name": n, "price": p} for i, (n, p) in enumerate(PRODUCT_LIST)}

NOTES = [
    "", "", "", "Please leave at the door.", "Gift wrap, please.", "Call before delivery.",
    "Customer asked for a faster delivery.", "Second order this month.", "Address changed after ordering.",
]
STATUSES = ["delivered"] * 6 + ["shipped"] + ["cancelled"] * 2 + ["pending"]


def _make_customers(count=40):
    names = [f"{f} {l}" for l in LAST for f in FIRST]
    _rng.shuffle(names)
    customers = {}
    for i in range(count):
        cid = 100 + i
        name = names[i]
        customers[cid] = {
            "id": cid,
            "name": name,
            "email": name.lower().replace(" ", ".") + "@example.com",
            "city": _rng.choice(CITIES),
            "joined": f"2025-{_rng.randint(1, 12):02d}-{_rng.randint(1, 28):02d}",
        }
    return customers


def _make_orders(customers, count=120):
    orders = {}
    for i in range(count):
        oid = 5000 + i
        items = []
        for pid in _rng.sample(sorted(PRODUCTS), _rng.randint(1, 3)):
            product = PRODUCTS[pid]
            items.append({"product_id": pid, "name": product["name"], "qty": _rng.randint(1, 4), "price": product["price"]})
        orders[oid] = {
            "id": oid,
            "customer_id": _rng.choice(sorted(customers)),
            "status": _rng.choice(STATUSES),
            "created": f"2026-{_rng.randint(1, 9):02d}-{_rng.randint(1, 28):02d}",
            "items": items,
            "total": sum(x["qty"] * x["price"] for x in items),
            "note": _rng.choice(NOTES),
        }
    return orders


CUSTOMERS = _make_customers()
ORDERS = _make_orders(CUSTOMERS)

# More data, used by the extra tools in later lessons.
STOCK = {pid: _rng.randint(0, 80) for pid in PRODUCTS}
SHIPPING = {
    oid: {"order_id": oid, "carrier": _rng.choice(["FastShip", "PostOne", "BlueVan"]), "tracking": f"TRK{oid}{_rng.randint(100, 999)}"}
    for oid in ORDERS
}
REVIEWS = {
    pid: [{"stars": _rng.randint(1, 5), "text": _rng.choice(["Works well.", "Broke after a week.", "Good value.", "Not as described.", "Love it."])}
          for _ in range(_rng.randint(3, 6))]
    for pid in PRODUCTS
}
