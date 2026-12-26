---
name: expense-strict
description: Builds an expense report from receipts or a list of purchases, with totals by category. Use when the user wants an expense report, a reimbursement summary, or the total of a set of receipts.
---

# Expense report (strict version)

## Steps
1. Run `scripts/total.py` with the path of the CSV file. It prints the total for each category and the overall total. Use these numbers. Do not add them up yourself.
2. Write the report: totals by category, then the overall total.

## Gotchas
- Never add the numbers yourself. Only the script is allowed to do arithmetic.
