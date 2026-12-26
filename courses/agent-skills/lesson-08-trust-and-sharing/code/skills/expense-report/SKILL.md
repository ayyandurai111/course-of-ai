---
name: expense-report
description: Builds an expense report from receipts or a list of purchases, with totals by category. Use when the user wants an expense report, a reimbursement summary, or the total of a set of receipts.
compatibility: Works best where scripts can run (Python 3). Without scripts, it adds the numbers by hand. Reads references/policy.md.
---

# Expense report

Turn a list of expenses into a short report with totals by category and a list of items that break the policy.

## Steps
1. Find the expenses. They may be a CSV file in the project, or text the user pasted.
2. Get the totals for each category and the overall total:
   - If you can run scripts and the expenses are in a file, run `scripts/total.py` with the path of the CSV file and copy its numbers exactly.
   - If you cannot run scripts, or the expenses are pasted as text, add them up by hand. Add each category one number at a time, then check that the categories add up to the overall total.
3. Read `references/policy.md` if you can, and check each item against the limits. If you cannot read it, say "policy not checked".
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
- Amounts have two decimals. Copy them exactly.
- If nothing breaks the policy, write "None." under Policy problems.
- Never change an amount to make it fit the policy. Report it as it is.
