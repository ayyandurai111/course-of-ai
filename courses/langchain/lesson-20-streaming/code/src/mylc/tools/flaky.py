# tools/flaky.py: a tool that fails on purpose, so you can watch retries work. Real tools fail like this
# when a network or a service has a bad moment.
from langchain.tools import tool


class Flaky:
    """Fails the first `failures` times it is called, then works."""

    def __init__(self, failures: int):
        self.failures = failures
        self.calls = 0

    def call(self) -> None:
        self.calls += 1
        if self.calls <= self.failures:
            raise ConnectionError(f"the order service did not answer (attempt {self.calls})")


FLAKY = Flaky(failures=2)


def reset(failures: int) -> Flaky:
    """Start again with a fresh counter."""
    global FLAKY
    FLAKY = Flaky(failures)
    return FLAKY


@tool
def order_status(order_id: str) -> str:
    """Look up the shipping status of an order by its id, for example 'A-1001'."""
    FLAKY.call()
    return f"Order {order_id}: shipped on Tuesday, arrives in 3 business days."
