# tools_write.py  (Lesson 7: two tools that CHANGE things)
# A read tool only looks. These two act: one gives money back, one sends a message. Mistakes here cost real money,
# which is why every use must be approved by a person (see guarded.py).
from codemode import shop

OUTBOX = []  # emails the "shop" sent. Nothing really leaves your computer.


def refund_order(order_id: int, reason: str) -> dict:
    """Refund one order (changes data: a person must approve each use). Needs the order id and a short reason."""
    if order_id not in shop.ORDERS:
        raise ValueError(f"No order {order_id}. Order ids start at 5000.")
    order = shop.ORDERS[order_id]
    if order["status"] == "refunded":
        raise ValueError(f"Order {order_id} is already refunded.")
    order["status"] = "refunded"
    return {"order_id": order_id, "refunded": order["total"], "reason": reason}


def send_email(to: str, subject: str, body: str) -> dict:
    """Send an email to a customer (changes data: a person must approve each use)."""
    OUTBOX.append({"to": to, "subject": subject, "body": body})
    return {"sent_to": to, "subject": subject}


WRITE_FUNCTIONS = [refund_order, send_email]
