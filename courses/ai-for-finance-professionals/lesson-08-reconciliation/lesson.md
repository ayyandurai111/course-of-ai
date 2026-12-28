# Lesson 8: Reconciliation: Match, Flag, Explain

Goal: Match two sources, list every exception, and prove your result by hand.
Module: Close and controls

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/use-cases/reconcile-transactions-across-your-accounts and https://openai.com/academy/finance/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Divya's bank statement shows 487095 on 30 November. Her ledger shows 464600. She has a day to explain the gap of 22495.

- **Match.** Give the AI both sides: the bank export and the ledger file. In Anthropic's example it matches each transaction and reports how many matched, how many need a new category and how many have discrepancies. In a plain chat, paste two small lists instead of a folder.
- **Exceptions.** Ask for an exceptions list with the date, the amount, which side has it and what it probably is. In Anthropic's example the discrepancies were a bank fee not recorded, interest income missing and a duplicate payment. Ask it to separate items that only arrive next month from items that need a fix.
- **Entries.** Ask for correcting journal entries as a proposal for review. Anthropic's example says the entries balance and use your chart of accounts IDs, and you should check both yourself. Its finance project instructions also say not to post anything to the ledger.
- **Checklist.** For any account, ask for a reconciliation checklist. OpenAI's prompt asks for the required support, the tie-out steps, the review questions and what to do when the account does not balance. Keep the checklist, so the next reconciliation starts from your own steps.

**More detail**

- **What you need.** Anthropic's example uses the Claude Desktop app. It calls the task a Cowork session, but Cowork is now part of Claude chat. Give it a folder with Work in a folder, or add single files with the plus button. The page estimates about 15 minutes.
- **Where files go.** Anthropic says the app reads local files only while it is open, and the files are processed on Anthropic's servers.
- **The method is not stated.** The page does not give date windows, amount tolerances or duplicate rules. If you need them, ask Claude to explain its matching logic.
- **Example counts do not add up.** In the page's sample, 128 matched plus 13 needing a category is 141, but it reports 147 transactions. It also reports 6 discrepancies and 13 journal entries. Treat it as an illustration and tie your own counts.
- **Useful follow-ups.** Anthropic suggests asking for the entries as a CSV for import, for a formal reconciliation summary for your records or an auditor, and for which categories needed the most adjustments.
- **Several months.** Claude can run parallel workstreams, such as January and February together. Give it access to your output folder first so it can save results there.
- **Check the totals.** Confirm that the statement's deposit and withdrawal totals match the summary. Review every entry before posting, especially duplicates and fees.

**Deep dive**

- **Method.** Compare the two closing balances. Write the gap. List items on one side only. Mark each as timing or fix. The listed items must add up to the gap.
- **Worked example (made up).** Divya's gap is 22,495. Items: an unrecorded bank fee of 495, a cheque not yet cleared of 20,000, and interest of 2,000 missing from the ledger. 495 plus 20,000 plus 2,000 is 22,495. The gap is explained.
- **Common mistake.** Accepting an exceptions list that does not add up to the gap. If the sum differs, an item is missing or wrong.
- **Ask yourself.** Which of these items needs an entry and which only needs time?
- **Red flags.** Stop if the AI matches two different payments because the amounts look alike. Stop if it counts a transaction twice.
- **Sign matters.** Write each exception with its sign. A fee reduces the ledger balance and interest increases it. Wrong signs can still look like they add up.
- **Variation: card statement.** For a card account, the two sides are the card statement and the expense file. The same steps apply.
- **Mini-exercise.** Make up eight bank lines and eight ledger lines with three differences. Ask for an exceptions list and check that it adds up to the gap.
- **Checklist.** Both balances written, gap stated, each item has a side and a type, sum equals gap, entries proposed not posted, reviewer named.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Post them straight away; B. Check that they balance and review them before anyone posts; C. Delete them; D. Send them to the bank. Correct: B. Why: The AI proposes. A person reviews and posts.

What should you do with the AI's proposed correcting entries?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Bank closing 487095, ledger closing 464600, gap 22495. Exceptions: bank charges 350 (bank only), interest credit 1245 (bank only), duplicate payment to Kaveri Couriers 23400 on 12 and 13 Nov (bank paid twice, ledger once), and cheque 45000 to Anand Travels recorded 29 Nov but not cleared by the bank until 3 Dec (timing, not an error). Proof: 464600 - 350 + 1245 - 23400 + 45000 = 487095.

**Weak:** `Reconcile these.`

**Strong:** `Below are my November bank statement lines and my ledger cash book lines (made up). Match them. List every exception with date, amount, which side has it and what you think it is. Separate items that only look late, because they appear next month, from items that need a fix. Then propose correcting journal entries for review only. Do not assume anything that is not shown. Write "To confirm" instead.`

**Your turn:** Run the strong prompt in a new chat without this course connected. Then prove the AI's result yourself: start from the ledger balance, apply its exceptions, and see whether you reach the bank balance. Paste the exceptions list and your proof.

**Hint if stuck:** If your proof does not reach the bank balance, an exception is missing or wrong.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Every exception has a date, an amount and a side
- Late items and fix items were kept apart
- The proof reaches the bank balance

**Check questions**

Teacher note: 1. What is an exception? -> A line on one side only, or with a different amount.
Teacher note: 2. How do you prove the reconciliation? -> Adjust one balance by the exceptions and reach the other.
Teacher note: 3. What do you do with proposed entries? -> Review them. Do not post them.

**Keep in your work kit:** your reconciliation proof steps.
