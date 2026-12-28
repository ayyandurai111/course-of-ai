# Lesson 5: Excel and CSV Analysis: Ask for One Specific Task

Goal: Ask for a list of problems first, then one specific task, and check the formula yourself.
Module: Foundation and spreadsheets

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://openai.com/academy/finance/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Priya uploads a vendor spend file and types "analyse this". She gets a long general note about spending trends. She needed three things: which vendors are duplicates, which lines look mis-coded, and a total by category.

- **Specific.** In a spreadsheet, give a specific task rather than a broad question. OpenAI's finance guide gives examples: identify drivers of variance, check for anomalies, or summarize trends. A broad question without data gets a broad answer.
- **Upload.** Upload the Excel or CSV file so the AI works on the real rows. OpenAI says its data analysis works directly with CSV and Excel files and can return tables, charts and explanations. Use the masked copy you made in the last lesson.
- **Check first.** Ask for the problems first and approve each fix after. OpenAI's finance prompts ask the AI to spot duplication such as similar vendor names, to flag lines that look mis-coded or unusual, and to check for math errors and inconsistent dates. Then you decide what to change, and the file does not change silently.
- **Formulas.** Ask for the formula and a small example with cell references. OpenAI's own prompt for ARR and retention formulas asks for exactly that. A formula you can read and test on three rows is safer than a number you must trust.

**More detail**

- **Connect your files.** OpenAI says connectors to Google Drive or SharePoint can pull in budgets, planning documents and policies. This gives the AI real source material beside your spreadsheet.
- **Combine two kinds of input.** OpenAI says the strongest results come from combining connected context with data analysis. You then turn both into a recommendation, a summary or a decision memo.
- **Examples of analysis.** OpenAI's examples include finding costs that rise faster than expected, comparing actuals to plan by team or category, and spotting budget or revenue shifts early.
- **Data checks.** OpenAI lists anomaly investigation, metric validation and discrepancy resolution as a use case. The outputs it names are QA checklists, discrepancy hypotheses, validation steps and questions for owners.
- **Spend review prompt.** OpenAI's spend review prompt asks for the top changes against the last period, possible mis-coding or unusual items, and follow-up questions for owners.
- **Fill the placeholders.** OpenAI says many of its prompts have bracketed placeholders. Fill them in before you use the prompt.
- **Check the figures.** OpenAI says to verify figures against the source data. A table from the AI is a draft until you tie it to your file.

**Deep dive**

- **Method.** Write the request as a list of checks: what to find, which columns to use, and what to leave unchanged. Ask for a findings list before any fix.
- **Worked example (made up).** Priya's file has 900 rows. She asks for: similar vendor names, lines whose category looks wrong, and a total by category. The reply lists 6 vendor pairs, 14 lines and 5 totals. She checks that the 5 totals add up to the file total.
- **Common mistake.** Asking 'clean this file' and accepting the result. Changes you did not see cannot be reviewed.
- **Ask yourself.** Can I name the three columns this question needs? If not, the question is still too broad.
- **Red flags.** Stop if the row count after the analysis differs from the file. Stop if a total has no formula or row behind it.
- **Test on three rows.** Before you trust a formula on 900 rows, test it on three rows where you know the answer.
- **Variation: headcount file.** For a headcount list, ask for inconsistent start dates, duplicate employee IDs and missing cost centres. Ask for a list first, again.
- **Mini-exercise.** Write one request with three checks for a file you know. Add one line that says 'do not change the file'.
- **Checklist.** Masked copy used, specific task named, findings first, fixes approved one by one, totals tied to the source.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Analyse this file; B. List similar vendor names, mis-coded lines and mixed date formats before changing anything; C. Make it look professional; D. Tell me what you think. Correct: B. Why: A specific list of checks gives a specific answer, and nothing changes silently.

Which request gives the most useful answer on a vendor file?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Planted in the sample: three spellings of one vendor (Sri Lakshmi, Sri Laxmi, SRI LAKSHMI Stationers, merged total 19950); invoice INV-2205 appears twice with 38500; three date formats; a blank amount on INV-2207; a text amount 2,900 on INV-2209; a laptop (Hari Laptops, 64000) coded to Stationery. Without the duplicate invoice, Anand Travels is 104500 (143000 if the duplicate is counted). Total without the duplicate and with the blank as zero: 304450. By category without the duplicate: Stationery 83950, Courier 6000, Travel 104500, Software 70000, Marketing 40000.

**Weak:** `Analyse this file.`

**Strong:** `I will upload a vendor spend extract with invoice, date, vendor, category and amount. Do not change anything yet. First list: similar vendor names, duplicate invoice numbers, dates in different formats, blank or text amounts, and lines that look mis-coded. Then give the top 5 vendors by spend after merging similar names. Then give a formula for total by category, with a small example using cell references.`

**Your turn:** Paste the sample extract into a sheet or save it as a CSV. In a new chat without this course connected, run the strong prompt. Check three things yourself: one duplicate the AI found, one vendor total, and the formula on three rows. Paste the AI's list and your three checks.

**Hint if stuck:** Add up one vendor by hand before you trust the top 5.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The AI listed problems before changing anything
- A vendor total was checked by hand
- The formula was tested on three rows

**Check questions**

Teacher note: 1. Why ask for problems before fixes? -> So you approve each change.
Teacher note: 2. What did merging similar names change? -> The top vendor ranking.
Teacher note: 3. How do you check a formula? -> Apply it by hand to a few rows.

**Keep in your work kit:** your specific-task prompt.
