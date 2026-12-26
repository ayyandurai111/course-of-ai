# tasks.py: three questions about the shop, with the right answers worked out by plain code.
# We use them to check whether an agent got the answer right. The model never sees the answers.
from collections import defaultdict

from codemode import shop


def _top_cancelled():
    spent = defaultdict(int)
    for o in shop.ORDERS.values():
        if o["status"] == "cancelled":
            spent[o["customer_id"]] += o["total"]
    top = sorted(spent.items(), key=lambda kv: -kv[1])[:3]
    return [x for cid, total in top for x in (shop.CUSTOMERS[cid]["name"], str(total))]


def _best_city():
    revenue = defaultdict(int)
    for o in shop.ORDERS.values():
        if o["status"] == "delivered":
            revenue[shop.CUSTOMERS[o["customer_id"]]["city"]] += o["total"]
    city, total = max(revenue.items(), key=lambda kv: kv[1])
    return [city, str(total)]


def _lamps_sold():
    units = sum(i["qty"] for o in shop.ORDERS.values() if o["status"] == "delivered" for i in o["items"] if i["name"] == "Desk Lamp")
    return [str(units)]


TASKS = [
    {
        "id": "top-cancelled",
        "question": "Which 3 customers have the highest total money in cancelled orders? Give each name and the total.",
        "expected": _top_cancelled(),
    },
    {
        "id": "best-city",
        "question": "Which city has the most revenue from delivered orders? Give the city and the revenue.",
        "expected": _best_city(),
    },
    {
        "id": "lamps",
        "question": "How many Desk Lamp units were sold in delivered orders?",
        "expected": _lamps_sold(),
    },
]


def is_correct(task, answer):
    """True when every expected name and number appears in the answer (commas in numbers are ignored)."""
    text = (answer or "").replace(",", "")
    return all(e in text for e in task["expected"])
