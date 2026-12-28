# Lesson 4: Confidential Financial Data: Mask Before You Paste

Goal: Mask names and IDs but keep the amounts and rows, so the checks still work.
Module: Foundation and spreadsheets

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://openai.com/academy/responsible-and-safe-use/ and https://academy.claude.com/tutorials/getting-started-with-claude-for-finance

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Karthik pastes a full vendor payment batch into a chat to check one total. The batch has bank account numbers, a tax ID and a staff name. He only needed the four amounts and the row count.

- **Policy.** If you use ChatGPT at work, your company's rules come first. OpenAI says to check your organization's AI policies before you use it for work. If the policy is unclear, ask before you paste anything.
- **Mask.** Replace names, account numbers and IDs with stand-ins such as Vendor A, but keep every amount and every row. Then the total and the row count still tie, so the AI's checks still work. Look in free-text note columns too, because a phone number or a name can hide there.
- **Sharing.** Files in a shared project are open to everyone who has access. Anthropic also says scheduled tasks run when no one is watching, and its safety guidance says not to schedule tasks that access sensitive files. So decide who can see the data before you decide what to automate.
- **Files.** A spreadsheet from outside can hide instructions for the AI. The Claude for Excel guide says to use it only with trusted spreadsheets, because files from external sources can try to make the add-in extract data or change records. Treat vendor files and downloaded templates as untrusted until you know where they came from.

**More detail**

- **No list of banned data.** OpenAI's page does not list what to keep out of prompts. So your own company policy and your own masking rules are the guide.
- **Recording features.** OpenAI says recording features may capture personal information and are available only if a workspace admin enables them. Get every participant's agreement first and follow your organization's policy.
- **Not a licensed professional.** OpenAI says ChatGPT is not a licensed professional. Do not rely on it alone for legal or financial decisions. Check with a qualified expert or your policy first.
- **Verify in three steps.** OpenAI says to double-check critical facts against trusted sources. If you used search or deep research, open the links and check the citations. Have a person review important work.
- **Keep a record.** If your employer expects you to disclose AI use, OpenAI says to keep conversation links or logs. Then others can see how the AI helped.
- **Excel retention.** Anthropic's Claude for Excel page says it does not inherit custom data retention settings your organization may have set. Its activity is not in Enterprise audit logs.
- **Live sharing beta.** Anthropic says live dashboard sharing lets viewers see results through your connection, even without their own ledger access. They can see everything a query returns, including data not shown on the page.

**Deep dive**

- **Method.** Before you paste, ask four questions: what do I need checked, which columns are needed, which columns hold identities, and who will see the chat. Remove or replace the identity columns.
- **Worked example (made up).** Karthik's batch has 40 rows and a total of 612,400. He replaces vendor names with Vendor A to Vendor Z and then Vendor AA onwards, and deletes the bank column. The total is still 612,400 and the rows are still 40.
- **Common mistake.** Masking the name column but leaving a phone number in a free-text note. Search every text column before you share.
- **Ask yourself.** If this chat were opened by my manager tomorrow, would I be comfortable? If not, mask more.
- **Red flags.** Stop if the file came from outside and you do not know its source. Stop if the policy does not say whether the tool is allowed.
- **Keep a key.** Keep a small mapping table of stand-ins and real names, outside the chat. Use it only when you turn the answer back into real work.
- **Variation: payroll check.** For a payroll check, replace each employee with Staff 01, Staff 02 and so on. Keep the pay amounts and the row count.
- **Mini-exercise.** Take five made-up payment rows with a name, an account number and a note. Mask them so the total still ties. Write what you removed.
- **Checklist.** Policy read, identity columns masked, notes searched, total and rows still tie, audience decided, no scheduled run on sensitive files.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Paste the whole batch with bank details; B. Share a masked copy with the same rows and amounts; C. Send a photo of the bank statement; D. Share the portal login. Correct: B. Why: The check needs the amounts and the rows, not the identities.

What is the safest way to get a payment batch total checked?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. The sample batch has four rows and a total of 178500. Planted private items: vendor names, GSTIN, bank accounts, IFSC codes, a staff name with staff number, and a phone number hidden in a note. After masking the total must still be 178500 and the rows must still be four.

**Weak:** `Check this batch: [full batch with bank account numbers]`

**Strong:** `Here is a masked payment batch: Vendor A to Vendor D, with the real amounts. Check that the four amounts add up to the total shown, and list anything that looks odd. Tell me what extra detail you would need, so I can decide whether it is safe to share.`

**Your turn:** Take the sample batch and mask it: names, bank accounts, tax IDs, phone numbers and the staff name. Keep every amount and all four rows. Then, in a new chat without this course connected, ask an AI to check the total of your masked batch. Paste the masked batch and the AI's answer.

**Hint if stuck:** Read the note column slowly. Details hide there.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- No name, account number, ID or phone number is left
- The row count and the total match the original
- The total check was done on the masked copy

**Check questions**

Teacher note: 1. Why keep the amounts and rows when you mask? -> So the totals still tie.
Teacher note: 2. Where can private details still hide? -> In free-text notes.
Teacher note: 3. Whose rules come first? -> Your company's AI policy.

**Keep in your work kit:** your masking checklist.
