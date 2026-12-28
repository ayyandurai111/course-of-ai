# Lesson 3: Your Finance Project: Set It Up Once

Goal: Put your files and rules in one project so every month starts from the same setup.
Module: Foundation and spreadsheets

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/tutorials/getting-started-with-claude-for-finance and https://openai.com/academy/finance/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Every month Hari uploads the same template, the same account mapping and last month's commentary. Then he types the same rules again. One month he forgets one rule, and two lines are explained in a different style.

- **Project.** A project keeps the files and instructions you reuse in one place, and each chat you start there uses them. Anthropic's finance guide builds one for monthly variance commentary. You could also make one for board reporting or the annual budget.
- **Files.** Add the files that make the work repeatable: a commentary template, an account mapping, last month's approved commentary and this month's budget-vs-actuals export. The approved commentary is there as an example of your format. After each close, add that month's export with its transaction detail.
- **Rules.** Write your rules once, in the project instructions. The Anthropic example says to use only numbers from the files, to give the export row for each figure, to say so instead of estimating, and to give no tax or audit advice. It also says a variance is material when it is over 10% or $10,000, and that a positive variance on an expense line is unfavorable.
- **Sharing.** Everyone you share a project with can open its files, so leave out payroll detail and anything else they should not see. Anthropic says sharing needs a Team or Enterprise plan, and that editors can also change who has access. Give edit access only to the person who owns the files.

**More detail**

- **Project coordinator switch.** When you name the project, a Project coordinator switch may appear. Anthropic says to turn it off so you can share the project.
- **Start chats inside.** Anthropic says to start all your variance commentary chats in the project. Then every chat uses the same files and rules.
- **Access levels.** Anthropic suggests Can edit for the owners and Can view for everyone else. The reason is that editors can change who has access.
- **Who it is for.** Anthropic's suggested audience is FP&A analysts. They then work from the same template, account mapping and thresholds.
- **Order of the template.** One of Anthropic's example rules says to follow the order in the commentary template. The template gives the structure, so the AI does not choose one.
- **Missing features.** Anthropic says admins on Team and Enterprise plans decide which connectors and plugins members can add. They can also turn off skills, sharing or dashboards, so ask your admin if a feature is missing.

**Deep dive**

- **Method.** List what you retype every month. Move each item into one of three places: a file, a rule in the instructions, or a one-time note for a single chat.
- **Worked example (made up).** Hari's project holds four files: template, mapping, last month's commentary and the November export. His rules say material over 10% or 10,000. In December he adds only the December export.
- **Common mistake.** Putting a one-time remark in the project instructions, for example 'ignore the Pune audit fee'. Next month the AI ignores a line it should explain.
- **Ask yourself.** If a new colleague opened this project, could they produce the same commentary as I do? If not, a rule or a file is missing.
- **Red flags.** Stop if the project holds payroll detail, a password or a bank login. Stop too if you cannot say who has edit access.
- **Variation: board reporting.** For a board project, the files are the board template, the last approved pack and the definitions list. The rules are your own: who signs off and what 'material' means.
- **Keep the example separate.** Last month's approved commentary shows your format. Do not paste last month's reasons into this month's draft, because those reasons may not apply.
- **Mini-exercise.** Write three rules that stay true every month and one remark that does not. Put the three in a project-instruction draft. Keep the remark for a single chat.
- **Checklist.** Template added, mapping added, rules written, sharing checked, owner named, first chat started inside the project.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. A one-time remark about one vendor; B. Your materiality line, sign rule and "say so instead of estimating"; C. Your bank login; D. The full payroll sheet. Correct: B. Why: Put in what stays true every month.

Which of these belongs in a finance project's instructions?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. The sample has four lines. Rule: material when over 10% or 50000. Expected: only Travel (row 2, +48000, +40%) is material. Training is exactly -10.0%, so it is NOT over 10%. Travel's reason is not in the files, so the commentary must say To confirm. Total actual 485000 against budget 430000, +55000, +12.8%.

**Weak:** `Here is the template, the mapping and last month again. Write the commentary.`

**Strong:** `Project instruction: Use only numbers from the files in this project and give the export row for each figure. A variance is material when it is over 10% or 50000. A positive variance on an expense line is unfavorable. Follow the order in commentary-template. If a reason is not in the files, write "To confirm". Do not give tax or audit advice.`

**Your turn:** Create one project with the sample files below and your own version of the instruction. In a new chat inside the project, ask for the November variance commentary for cost centre 410 and paste the result. If your plan has no projects, paste the instruction and the files at the top of a new chat instead.

**Hint if stuck:** Test it on a month you know well, and do not add that month's approved commentary to the project.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The instruction is short and has a materiality line
- Only made-up files were added
- The commentary cites a row and marks open reasons To confirm

**Check questions**

Teacher note: 1. Why put the rules in the instructions? -> So every chat starts with them.
Teacher note: 2. What does the AI write when a reason is missing? -> To confirm, not a guess.
Teacher note: 3. Who can open the files when you share the project? -> Everyone you share it with, so leave out payroll detail.

**Keep in your work kit:** your finance project instruction.
