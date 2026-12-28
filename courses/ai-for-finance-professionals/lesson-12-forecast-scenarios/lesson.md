# Lesson 12: Forecasts and Scenarios: Show Your Assumptions

Goal: Run base, upside and downside on one driver tree and log every assumption you changed.
Module: Analysis and planning

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/use-cases/forecast-scenarios and https://openai.com/academy/finance/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Karthik's director asks what happens if volume drops 10%. He changes the model in three places and forgets one. Now the base, upside and downside cases are not built on the same drivers.

- **Source.** Start from the latest closed actuals. Anthropic says pulling them into the driver model rebases the forecast on what just closed, so every scenario starts from the same true-up. Then the planning cycle does not wait for a manual roll-forward.
- **Same tree.** Ask for base, upside and downside in one run. Anthropic says this keeps the three cases on the same driver tree, so the only thing that differs is the assumptions you can defend. If you build them in separate chats, you cannot compare them.
- **Log.** Ask for the assumptions you changed and by how much. Anthropic says this produces the audit trail leadership asks for first: the memo explains the why and the log shows the what. OpenAI's scenario prompt also asks for 3 early warning indicators for each case.
- **Official.** Keep working scenarios separate from the official forecast. OpenAI's finance team says a working scenario never changes the approved forecast on its own. Only a named reviewer approves a change to the official numbers.

**More detail**

- **Inputs.** Anthropic's example folder holds a driver model, a headcount plan and last quarter's assumptions memo. For monthly re-forecasts, make a project from the folder so the model and memory stay attached.
- **The prompt in five parts.** It asks Claude to pull in the latest actuals, extend the model through the next four quarters, run base, upside and downside cases, list each assumption changed and by how much, and write a one-page plain-English memo.
- **Write-back.** Anthropic says new periods and scenario tabs are written as working formulas beside the originals in the folder.
- **Outputs.** The page lists an extended model with four new quarters, three scenario tabs with live formulas, an assumptions list and a one-page leadership memo.
- **Ask for doubts.** Anthropic says adding a line like 'flag anything you are not confident about' shows where to focus your review.
- **Pick your own cadence.** The page's schedule example runs every Monday at 9:00am, but the page's own text says the re-forecast is due on the same day each month. Choose a schedule that fits your close.
- **More from OpenAI.** OpenAI lists assumption checklists, driver frameworks, scenario tables and input-validation questions for forecasting. Its headcount plan check looks for math errors, inconsistent start dates and missing assumptions.

**Deep dive**

- **Method.** Write the driver list once. Change only drivers, never formulas. Record each change in a log with the old value, the new value and the reason.
- **Worked example (made up).** Base volume is 10,000 units. The downside case sets volume to 9,000, a fall of 10%, and keeps price at 50. Revenue falls from 500,000 to 450,000, a drop of 50,000. Only one driver changed.
- **Common mistake.** Changing a number in a result cell in one case. The cases then differ for a reason nobody logged.
- **Ask yourself.** If I give the log to a colleague, can they rebuild the downside case without me?
- **Red flags.** Stop if the cases start from different actuals. Stop if a scenario is saved over the official forecast.
- **Defensible ranges.** For each driver, write the reason for the upside and downside values. A range with no reason is a guess.
- **Variation: cost case.** The same steps work for a cost-cutting case. Change the cost drivers and keep volume and price fixed.
- **Mini-exercise.** Pick two drivers in a made-up model. Write base, upside and downside values and one early warning sign for each case.
- **Checklist.** Same actuals, same driver tree, three cases in one run, log complete, memo matches log, official forecast untouched, reviewer named.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. A different tool for each; B. The same driver tree with only the assumptions changed; C. The same chart colours; D. Longer memos. Correct: B. Why: If only assumptions differ, the difference between cases can be defended.

What makes three scenarios comparable?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Sample model: units per quarter 2000, 2100, 2200, 2300; price 500; unit cost 320. Gross margin = revenue minus units times unit cost. Base: units 8600, revenue 4300000, gross margin 1548000. Upside (units +10%): units 9460, revenue 4730000, gross margin 1702800. Downside (units -10% and unit cost +5%, 336): units 7740, revenue 3870000, gross margin 1269360. Downside Q1: units 1800, revenue 900000, gross margin 295200.

**Weak:** `Make a forecast with scenarios.`

**Strong:** `Using the baseline drivers below, create base, upside and downside scenarios for the next four quarters. Keep the same driver tree in all three. For each scenario list the assumptions you changed and by how much, the impact on revenue and gross margin, and 3 early warning indicators. Then write a one-page memo in plain English. Mark anything you are not confident about. This is a working scenario, not the official forecast.`

**Your turn:** Run the strong prompt in a new chat without this course connected. Then rebuild one quarter of the downside by hand: units times price, minus units times unit cost. Paste the scenario table, the assumptions log and your hand check.

**Hint if stuck:** Your hand check must use the changed assumptions, not the base ones.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- All three scenarios use the same drivers
- Every change is logged with its size
- One quarter was rebuilt by hand

**Check questions**

Teacher note: 1. Why start from the latest closed actuals? -> Every scenario then starts from the same true-up.
Teacher note: 2. What does the assumptions log show? -> What changed and by how much.
Teacher note: 3. Can a scenario replace the official forecast? -> No. Only an approved update can.

**Keep in your work kit:** your scenario prompt and assumptions log.
