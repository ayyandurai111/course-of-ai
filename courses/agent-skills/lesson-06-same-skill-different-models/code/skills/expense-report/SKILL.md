---
name: expense-report
description: Builds an expense report from receipts or a list of purchases, with totals by category. Use when the user wants an expense report, a reimbursement summary, or the total of a set of receipts.
compatibility: Needs to read files and run Python scripts. If scripts cannot run, add up the amounts by hand.
---

# Expense report

Turn a list of expenses into a short report with totals by category and a list of items that break the policy.

## Steps
1. Find the expenses file. If the user pasted the expenses as text, save nothing: just use the text.
2. Run `scripts/total.py` with the path of the CSV file. It prints the total for each category and the overall total. Use these numbers. Do not add them up yourself.
3. Read `references/policy.md` and check each item against the limits.
4. Write the report in the format below.

## Format

    ## Totals
    - <category>: <amount>
    - Overall: <amount>

    ## Policy problems
    - <date> <description>: <what is wrong>

    ## Summary
    <one sentence>

## Gotchas
- The script reports amounts to two decimals. Copy them exactly.
- If nothing breaks the policy, write "None." under Policy problems.
- Never change an amount to make it fit the policy. Report it as it is.
