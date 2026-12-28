# Lesson 11: Variance Analysis: Explain the Why

Goal: Draft commentary from the rows, with your threshold, and mark open reasons To confirm.
Module: Analysis and planning

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/use-cases/explain-a-variance and https://openai.com/academy/finance/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Hari's budget-against-actual shows spend 82000 over budget. His manager asks why. He has seven lines and ten minutes.

- **Threshold.** Say your materiality line in the prompt, for example 10% or 50000. Anthropic's guide says this makes the narrative cover what matters and skip the rest. A line exactly at 10% is not over 10%, so decide in advance how a line on the boundary is treated.
- **Audience.** Name the audience in the prompt. Anthropic says that for leadership the same numbers are written with less line-level detail and more interpretation than an audit version. Also say where the output goes, so the AI knows the format.
- **Drivers.** Ask for the top drivers and separate timing items from structural ones. OpenAI's variance prompt asks for the top 3 drivers, a split of timing against structural items, and 3 follow-ups to confirm with owners. Ask for one-time items as their own group too.
- **Unknowns.** Ask the AI to flag any line where the driver is not clear from the data. Anthropic's guide marks such items "To confirm" instead of filling them in, and lists the assumptions at the end. Then check in order: total against the export, each figure against its row, each reason against what you already know.

**More detail**

- **Inputs in one folder.** Anthropic's example puts the current and prior month actuals, the budget and the chart of accounts in one folder. Claude reads from it and writes the commentary back there.
- **What the prompt asks.** The example compares actuals to the prior month and to budget. For each line over 10% or $50K, it explains what moved and why in plain English for leadership.
- **Match your voice.** Anthropic says to add last quarter's commentary to the folder. Claude then follows your structure and voice.
- **Below the line is left out.** Anthropic says lines under the threshold are left out on purpose. Check that the threshold matches your policy.
- **Save a skill.** Anthropic says to describe your rules and ask Claude to save the workflow as a skill, for example /variance-narrative. Review it before you save it.
- **Shared view.** Anthropic says you can publish an artifact that reads actuals through a connector, so it shows current numbers. Each viewer connects their own account.
- **Schedules need a live computer.** For runs on a local folder, your computer must be on and awake, with the Claude desktop app open.

**Deep dive**

- **Method.** State the rule, the audience and the output. Run it. Then list every line the AI explained and every line it skipped, and check both lists against the rule.
- **Worked example (made up).** Rule: over 10% or 50,000. Line A: 8% and 62,000, material. Line B: 14% and 9,000, material. Line C: 10.0% and 3,000, not material. Line D: 4% and 20,000, not material.
- **Common mistake.** Reading only the explained lines. A line the AI skipped may be above the rule.
- **Ask yourself.** Which sentence tells my manager what to do, not only what happened?
- **Red flags.** Stop if a reason sounds specific but you never gave it. Stop if the totals in the text differ from the export.
- **One-time items.** Keep one-time items in their own short list. A manager decides differently about a one-time cost than about a trend.
- **Variation: revenue lines.** For revenue, say which sign is favorable. Do not let the AI reuse the cost sign rule.
- **Mini-exercise.** Write four made-up lines with budget, actual, percent and amount. Apply your rule and mark each material or not. Then ask the AI and compare.
- **Checklist.** Rule stated, audience named, boundary decided, timing and structural split asked, unknowns marked To confirm, reviewer named.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Yes, always; B. No, it is not over 10% and the amount is under 50000; C. Only if the AI says so; D. Yes, because it is a saving. Correct: B. Why: The line is on the boundary. It is not over 10%, and 3000 is under 50000.

A line is exactly 10.0% under budget and the rule says "over 10% or 50000". Is it material?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Rule: over 10% or 50000. Material: Travel row 2 (+48000, +40%; known reason: one-time sales meet 41000, so 7000 is unexplained), Outsourced services row 6 (+61000, +67.8%, timing: contract started a month early), Recruitment fees row 7 (-40000, -100%, no reason, To confirm), Office supplies row 8 (+6000, +24%, no reason, To confirm). Not material: Software -5%, Marketing +7%, Training exactly -10.0%. Total actual 667000 against budget 585000, +82000, +14.0%.

**Weak:** `Explain the variances.`

**Strong:** `Draft November variance commentary for cost centre 410 for my manager. Use only the budget-vs-actual rows below and the known reasons list. A line is material when it is over 10% or 50000. Explain each material line: amount, percent, driver, and whether it is timing, one-time or structural. Cite the row number for each figure. If the reason is not in the known reasons list, write "To confirm" and name who should confirm. List your assumptions at the end. Keep it under 200 words.`

**Your turn:** Run the strong prompt in a new chat without this course connected. Then check in this order: the total against the export, each figure against its row, each reason against the known list. Paste the commentary and your three checks.

**Hint if stuck:** Count how many lines you expect to be material before you read the answer.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The threshold was applied, including the boundary line
- Every figure cites a row
- Open reasons say To confirm

**Check questions**

Teacher note: 1. Why name the audience? -> It changes the level of detail.
Teacher note: 2. What do you write when the driver is not in the data? -> To confirm, and who should confirm it.
Teacher note: 3. What do you check first? -> The total against the export.

**Keep in your work kit:** your variance commentary prompt.
