"""total.py: add up a CSV of expenses by category.
Usage: python total.py path/to/expenses.csv
The CSV needs these columns: date, category, description, amount."""
import csv
import sys
from collections import defaultdict
from decimal import Decimal

if len(sys.argv) != 2:
    sys.exit("Usage: python total.py path/to/expenses.csv")

totals, count = defaultdict(Decimal), 0
with open(sys.argv[1], newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        totals[row["category"]] += Decimal(row["amount"])
        count += 1

for category in sorted(totals):
    print(f"{category}: {totals[category]:.2f}")
print(f"overall: {sum(totals.values()):.2f} ({count} items)")
