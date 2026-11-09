# main.py: print a short report about the shop stock.
from helpers import format_price
from inventory import Inventory


def main():
    shop = Inventory()
    shop.add("tent", 3, 12900)
    shop.add("lantern", 10, 1850)
    shop.add("stove", 0, 4500)
    for name, item in shop.items.items():
        print(f"{name}: {item['count']} in stock, {format_price(item['price'])} each")
    print("Total value:", format_price(shop.total_value()))
    print("Out of stock:", ", ".join(shop.out_of_stock()) or "nothing")


if __name__ == "__main__":
    main()
