# Lesson 12: Scheduled Tasks: Weekly Status Report

Goal: Create a recurring task that drafts a report for your review, and know how to check, pause and edit it.
Module: Automation and proactive agents

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-claude-cowork and https://support.claude.com/en/articles/13364135-use-claude-cowork-safely and https://academy.claude.com/courses/introduction-to-claude-cowork/scheduled-tasks

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Every Friday at five Yamini builds the same status report. She wants Claude to do it. But a task that runs while she is away cannot be watched in real time, so she must decide what it may do before it runs.

- **Set once.** Describe the task and how often once. Claude saves your prompt as the instructions and runs it on that schedule.
- **Do it once first.** Run the task once yourself, check the result is right, then ask Claude to make that process recurring.
- **Draft, do not send.** Until you trust a task, tell it to draft for your review instead of sending. Check the approval mode after you create it.
- **Review and pause.** Look at past runs. Pause or delete a task you no longer use.

**More detail**

- **How often.** The Help Center lists hourly, daily, weekdays, weekly or manual. Each run is its own session you can open later.
- **Where it runs.** It says scheduled tasks run remotely, even if your computer is asleep. If you pick a folder, Require this computer turns on, so the task runs only while your computer is awake and Claude Desktop is open.
- **Manage.** You can view tasks, see upcoming and past runs, edit instructions, cadence or approval mode, pause, resume, delete or run on demand.
- **Safe habits.** The safety guide says to start simple, avoid sensitive data and consequential actions, name the sites a task may use, be careful with saved logins and review output after each run.
- **Saved logins.** The safety guide warns that a scheduled task you approve can sign in to a site on your behalf on later runs, including when you are away, usually without asking.
- **No live watching.** It says scheduled tasks run in the cloud and can work while you are away, so you cannot monitor them in real time. It advises starting with low-risk tasks such as summaries.

**Deep dive**

- **Prompt shape.** Task, inputs, output, then the rule: draft only, do not send, say "missing" if an input is not there.
- **First run on a copy.** The Academy advises testing the first run on a copy of the data before pointing it at live files.
- **Worked example (made up).** Every Friday at 4 pm: read the three sample sheets and write a five-line draft status. If a sheet is missing say so. Do not email.
- **Your review slot.** Put a reminder in your calendar after each scheduled run. An unreviewed output is not finished.
- **Common mistake.** Scheduling a task that sends emails before you have watched it work three times.
- **A review habit.** After each run: open it, check three numbers, write ok or fix.
- **Date in the name.** Ask for the file name to include the date so old and new drafts are not mixed.
- **Handle failure.** Add a line: if you cannot finish, write what is missing and stop.
- **Pause when inputs stop.** Pause a task when its inputs will not be updated, such as during a holiday.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Draft for review, not send; B. Send automatically on day one; C. Skip all approvals; D. Use real customer data. Correct: A. Why: A draft lets you review before anything leaves.

What is the safest way to start a scheduled report?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Send my report every Friday.`

**Strong:** `Every Friday at 4 pm, read the three sample sheets and write a five-line draft status. If a sheet is missing, say "missing". Do not send anything. Save the draft for my review.`

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Write the schedule instruction for a weekly report of yours using the three rules: draft only, say missing, never send. If your app has scheduled tasks, create it and run it once on the sample data. If not, run the prompt by hand. Paste your instruction and the output.

**Hint if stuck:** Say the day, the time and the output in one sentence.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Day, time and output are stated
- The task is draft-only
- Missing inputs are handled

**Check questions**

Teacher note: 1. What does Require this computer mean? -> The task runs only while your computer is awake and Claude Desktop is open.
Teacher note: 2. What do you do after a run? -> Review it.
Teacher note: 3. When should you pause a task? -> When you no longer use it.

**Keep in your work kit:** your scheduled task instruction.
