# inventory.py: a small stock list for a shop. Items have a name, a count and a price in cents.


class Inventory:
    """Keeps track of what the shop has on its shelves."""

    def __init__(self):
        self.items = {}

    def add(self, name, count, price):
        """Add an item, or add more of an item that is already there."""
        if count < 0:
            raise ValueError("count cannot be negative")
        if name in self.items:
            self.items[name]["count"] += count
        else:
            self.items[name] = {"count": count, "price": price}

    def remove(self, name, count):
        """Take some items off the shelf. Raises an error if there are not enough."""
        item = self.items.get(name)
        if item is None:
            raise KeyError(f"no item called {name}")
        if item["count"] < count:
            raise ValueError(f"only {item['count']} {name} left")
        item["count"] -= count

    def total_value(self):
        """The value of everything in stock, in cents."""
        return sum(i["count"] * i["price"] for i in self.items.values())

    def out_of_stock(self):
        """Names of the items with a count of zero."""
        return sorted(n for n, i in self.items.items() if i["count"] == 0)

    def cheapest(self):
        # TODO: skip items that are out of stock
        if not self.items:
            return None
        return min(self.items, key=lambda n: self.items[n]["price"])

    def restock_list(self, minimum=5):
        # FIXME: the minimum should come from a settings file
        return sorted(n for n, i in self.items.items() if i["count"] < minimum)
