# Lesson 6: Claude in Excel: Work Inside the Workbook

Goal: Ask questions and make edits inside the workbook, on a copy, and check what changed.
Module: Foundation and spreadsheets

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/tutorials/getting-started-with-claude-in-excel and https://claude.com/docs/office-agents/excel.md

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Lakshmi inherits a budget workbook with several tabs. The total on the summary tab looks too high, and one cell shows #DIV/0!. Before, she clicked through formulas for an hour.

- **Ask.** Claude for Excel answers questions about your open workbook, and the answers carry cell-level citations you can click. Anthropic's examples are "Walk me through how the revenue number in cell C42 is calculated" and "What assumptions drive the gross margin forecast?" Use the citation to open the cell and see for yourself.
- **Change.** Claude updates cell values while keeping formula relationships intact, so downstream cells recompute. It warns you before it overwrites existing data. Anthropic's best practice is to start with a trusted copy of the workbook before asking for wide edits.
- **Debug.** Select the problem and ask for the root cause. Anthropic's examples ask where a #REF! error comes from and why a cell returns #DIV/0. Claude can also sort, filter, edit pivot tables, apply conditional formatting and create data validation dropdowns.
- **Limits.** Anthropic does not recommend Claude for Excel for audit-critical calculations without verification, for final client deliverables without human review, or for highly sensitive data without proper controls. Data tables, macros and VBA are not supported. Use it only with trusted spreadsheets, and read every confirmation it asks for.

**More detail**

- **Plans.** Anthropic's page says Claude for Excel is generally available on Pro, Max, Team and Enterprise plans.
- **Supported Excel.** It runs on Excel for the web, on Windows with Microsoft 365 build 16.0.13127.20296 or later, and on Mac version 16.46 or later with build 21011600 or later.
- **Unsupported Excel.** It does not run on Excel 2016 or 2019 perpetual or volume licences, on iPad, or on Android. Check your version before you plan a workflow around it.
- **Standing instructions.** In the add-in sidebar, open Settings and use the Instructions field. What you write there applies to every Excel conversation, such as number format or currency. It does not carry over to PowerPoint or Word.
- **Long chats.** Anthropic says long conversations are compacted automatically into new ones, so the chat does not run out of context.
- **Where history is kept.** Chat history is stored in your browser on your own device, not on Anthropic's servers. Anthropic also says inputs and outputs are deleted on the backend within 30 days, with some exceptions.
- **Connectors.** Anthropic names S&P Global, LSEG and Daloopa as examples of connectors that bring outside context into the workbook.
- **The tutorial page is short.** The Claude Academy tutorial is a 7-minute video page with few written details, so use the documentation page for facts.

**Deep dive**

- **Method.** Save a copy, ask one question about the workbook, click the citation to check the cell, then ask for one small change. Review the change before the next one.
- **Worked example (made up).** Lakshmi's summary shows 1,250,000 but the tabs add to 1,190,000. She asks where the summary total comes from. The citation points to a cell that also counts a subtotal row. She asks for the fix on her copy only.
- **Common mistake.** Asking for a wide edit on the live file. If the result is wrong, there is no clean version to return to.
- **Ask yourself.** Did I click the citation, or did I trust the sentence? Open the cell every time.
- **Red flags.** Stop if the file came from a vendor or from the web and you did not check it. Stop if a confirmation asks for something you did not request.
- **Be specific.** 'Change the discount rate to 8% and update dependent calculations' is better than 'fix the model'. Say which cell, which value and what must not move.
- **Variation: debugging.** For an error, ask for the root cause first and the fix second. Then ask what other cells depend on the changed cell.
- **Mini-exercise.** On a copy of a small workbook, ask Claude to explain one total. Follow the citation. Write whether the explanation matched what you see.
- **Checklist.** Copy made, file trusted, version supported, question specific, citation opened, change reviewed, original untouched.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Work on the live file to save time; B. Start with a trusted copy; C. Turn off all warnings; D. Delete the other tabs. Correct: B. Why: Anthropic's guide says to start with a trusted copy before asking for wide edits.

Before asking Claude to edit a workbook widely, what should you do?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Sample has ten rows. SUM of Actual is 786000; the typed TOTAL is 800000, so it was typed by hand and is wrong by 14000. The Admin Events row has budget 0, so the percent column gives #DIV/0!. Pivot of Actual by department: Sales 458000, Ops 252000, HR 27000, Admin 49000. If the learner has no Claude for Excel, accept the same questions asked in a chat app with the data pasted.

**Weak:** `Fix this workbook.`

**Strong:** `Walk me through how the total in the Actual column is calculated. Then tell me where the #DIV/0! in the variance percent column comes from. Do not change anything yet. After I confirm, build a pivot of Actual by department.`

**Your turn:** Paste the sample table into a copy of a workbook. Add two columns: variance (actual minus budget) and percent (variance divided by budget). Use Claude for Excel on that copy. If you do not have it, upload the sheet to your chat app and ask the same questions. Then check whether the pivot total equals the SUM of the Actual column. Paste the answers and your check.

**Hint if stuck:** A pivot that does not match the column total is a finding, not a failure.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Work was done on a copy
- The cause of the #DIV/0! was named
- The pivot total was compared with the column total

**Check questions**

Teacher note: 1. What do cell-level citations let you do? -> Click to the cell and verify.
Teacher note: 2. Name one thing not to rely on it for without verification. -> Audit-critical calculations.
Teacher note: 3. Why use only trusted spreadsheets? -> Files from outside can hide instructions.

**Keep in your work kit:** your workbook review steps.
