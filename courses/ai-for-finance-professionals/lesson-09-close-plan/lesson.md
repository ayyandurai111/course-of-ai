# Lesson 9: The Month-End Close Plan

Goal: Turn the close into a plan with owners, days and known failure points.
Module: Close and controls

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://openai.com/academy/finance/ and https://academy.claude.com/tutorials/getting-started-with-claude-for-finance

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Last month the close took nine days. Bank reconciliation started on Day 6. Two budget owners sent accrual inputs after Day 4. Nobody had planned for either.

- **Workback.** Ask for a workback plan: every task from Day 0 to Day 10, each with an owner role and a due day. OpenAI's prompt names the areas to cover: GL close, revenue review, accruals, reconciliations, reporting and reviews. Day 0 is the last day of the month in this lesson's sample.
- **Failure points.** Ask for the common failure points of each step, then add your own from last month. OpenAI's prompt asks the AI to list them. A plan that names where it usually breaks is easier to manage than a plain list of tasks.
- **Status.** Use one standard status template, a decision log and an escalation draft. OpenAI lists these as what ChatGPT can produce for a close and its operating cadence. One template means the controller reads every update in the same shape.
- **Schedule.** A scheduled task can repeat part of the close, but check its approval mode after you create it. Anthropic warns that a new scheduled task may be set to act without asking, so open it and check. It also says a run may wait for your answer, or finish without that tool, if a connector needs approval.

**More detail**

- **Skills in the finance plugin.** Anthropic says the finance plugin gives Claude procedures for variance analysis, reconciliation, journal entries and close tasks. You start one by typing a slash and its name.
- **Schedule example.** Anthropic's example runs a saved skill on weekdays at 8:00 AM when a new export appears in a SharePoint folder. You describe the task and timing, review the proposal and click Schedule.
- **Other way in.** You can also go to Scheduled, then New task, then Create with Claude.
- **Only if not sensitive.** Anthropic says to schedule only if the export is not sensitive. Otherwise run the skill yourself after close.
- **Check each draft.** Anthropic says to check every scheduled draft against its export before you share it.
- **Computer must be on.** For tasks that use local files, Anthropic says a run that uses a local folder needs your computer on and awake, with the Claude desktop app open.
- **Measure the change.** OpenAI suggests tracking whether reporting gets faster and cleaner. Its signals include shorter reporting cycles and more finance time spent guiding decisions.

**Deep dive**

- **Method.** List last month's tasks with the day each started and finished. Mark the three that ran late. Ask for a new workback plan that moves those three earlier.
- **Worked example (made up).** Last month: bank reconciliation started Day 6 and ended Day 9. The new plan starts it on Day 3 and asks bank statements by Day 2. Accrual inputs are due Day 3, not Day 4.
- **Common mistake.** Planning only the tasks and not the hand-offs. Most delays happen when one person waits for another.
- **Ask yourself.** For each task, who is waiting for it? If nobody, check if it is needed.
- **Red flags.** Stop if a task has no owner role. Stop if a scheduled task can act without asking and you did not check.
- **Variation: quarter close.** For a quarter close, use the same plan and add the extra review steps your auditors need. Keep Day 0 as the last day of the period.
- **One status shape.** Use the same three lines in every update: done, at risk, needs a decision. The controller then scans in seconds.
- **Mini-exercise.** Write a Day 0 to Day 10 plan with six tasks, an owner role for each and one failure point for each. Check that no two tasks depend on each other in a loop.
- **Checklist.** Tasks dated, owners named, failure points listed, status template chosen, approval mode checked, a person reviews each schedule output.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Forget it; B. Open it and check its approval mode; C. Give it your passwords; D. Turn off notifications. Correct: B. Why: A new scheduled task may be set to act without asking.

You just created a scheduled task for the close. What do you do next?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Sample dependencies: bank reconciliation needs AP payments final (Day 2); accruals need budget owner inputs (Day 3); variance commentary needs accruals and reconciliation; the controller review needs commentary. A conflict to catch: any plan that puts reconciliation or accruals before the inputs they depend on. Day 0 is 30 November, so Day 5 is 5 December.

**Weak:** `Make a close plan.`

**Strong:** `Create a month-end close workback plan for a team of 4 (Controller, AP executive, AR executive, FP&A analyst) covering GL close, revenue review, accruals, reconciliations, reporting and reviews. Use Day 0 to Day 10, with an owner role and a due day for each step. List the common failure points, and use my notes from last month to mark the ones we have already hit.`

**Your turn:** Use the sample task list and last month's notes. Run the strong prompt in a new chat without this course connected. Then turn the answer into a table with Owner, Day and Date (Day 0 is 30 November), and read it for one conflict: a task that starts before the task it depends on has finished. Paste the table and your conflict check.

**Hint if stuck:** Look at the tasks that need input from another team.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Every task has an owner and a day
- Last month's failure points are marked
- One dependency conflict was checked

**Check questions**

Teacher note: 1. In the sample, what is Day 0? -> 30 November, the last day of the month.
Teacher note: 2. Why list failure points? -> To watch where the close usually breaks.
Teacher note: 3. What do you check after making a scheduled task? -> Its approval mode.

**Keep in your work kit:** your close plan table.
