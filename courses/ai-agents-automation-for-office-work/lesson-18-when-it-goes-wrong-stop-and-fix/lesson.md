# Lesson 18: When It Goes Wrong: Stop and Fix

Goal: Stop an agent that is going wrong, remove its access, and write a rule so it does not repeat.
Module: Automation and proactive agents

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://support.claude.com/en/articles/13364135-use-claude-cowork-safely and https://support.claude.com/en/articles/17631495-get-started-with-claude-duet and https://openai.com/blog/introducing-dots

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Harish sees his agent browsing sites he never mentioned. It has also started talking about something unrelated to the task. He is not sure what to do first, and every second the agent is still working.

- **Stop first.** If something feels off, stop the task. Watch for files or sites you never mentioned, scope creeping, or requests for information you did not expect.
- **Look.** Open the plan, the progress, the task page or the activity view, and the list of past runs of any scheduled task, to see what it did.
- **Cut access.** Disconnect the app, set a tool to ask every time, switch to a stricter mode or pause scheduled tasks.
- **Fix and record.** Add a rule so it cannot repeat, and write down what happened.

**More detail**

- **What to watch.** The safety guide says to monitor tasks, not only commands, and to stop the task if something feels off. It also asks you to report suspicious behaviour.
- **Pausing.** The Help Center says Duet has a setting to pause all scheduled tasks, which stops scheduled tasks, check-ins and the morning brief while keeping your data. You can also turn Duet off and delete its data.
- **Visibility.** The Help Center says Duet shows its tasks in a list, and OpenAI says Activity View shows progress, including background work, and lets you redirect a dot.
- **Responsibility.** The safety guide says you remain responsible for messages sent, purchases, data changed and actions taken by scheduled tasks.
- **Report it.** The safety guide says that if Claude starts discussing unrelated topics, tries to reach unexpected resources or asks for sensitive information you did not expect, you should stop the task and report it using the in-app feedback button or the address it gives.
- **Links in computer use.** It says that if Claude clicks a link in one app, the link opens even if you did not give Claude permission to use the app it leads to, so monitor its actions.
- **Handing back the cloud browser.** The Duet Help Center says that when you hand back its cloud browser, Claude can read the page, including anything you typed but did not submit, and can use saved cookies and site data such as sign-ins and carts. Finish purchases and sign out first.
- **Human checks.** If a site asks for a human check, Duet asks how to continue and you can take control or cancel. While you are in control, Claude is not watching.

**Deep dive**

- **Order of response.** Stop, look, cut access, fix, record. Do not fix before you have looked.
- **Incident worksheet.** What happened. What it could read. What it did. How to undo. Which rule I add.
- **Worked example (made up).** An agent drafted a reply to the wrong supplier list. It was only a draft. Cause: no recipient limit. Rule added: only draft to the named sender.
- **Prefer small damage.** The best protection is what you set up before: drafts only, narrow access, a short ask list.
- **Common mistake.** Fixing the symptom without removing the access that caused it.
- **Decide in advance.** Write your stop plan before the agent runs: who stops it, how, and what you check.
- **Keep backups.** The safety guide advises backups of important files, so a mistake can be recovered.
- **Share the lesson.** Tell your team what happened and which rule you added.
- **Practise once.** Do a fire drill with sample data: stop a task, find the log, remove one access.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Wait and see; B. Stop the task; C. Give it more access; D. Delete your account. Correct: B. Why: Stop first, then look.

An agent is touching sites you never named. What is the first step?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own. After the practice task, also ask the learner to repeat their My Before task from lesson 2 and save it as My After.

**Weak:** `Something went wrong, undo it.`

**Strong:** `Stop. Show me every action you took in the last hour, which items you changed, and what you read. Do not take any more actions.`

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Read the sample incident log. Fill the incident worksheet with what happened, what it could read, what it did, how to undo it and the rule you would add. Paste your worksheet.

**Hint if stuck:** Begin with the entry where it went outside the task.

**Course finish:** Open your My Before note from lesson 2. Do the same task again now, using what you learned, with made-up data. Save it as "My After". Write the minutes, the number of edits you made and one difference you see.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The worksheet answers all five questions
- The first step is stop
- A rule that limits access is written
- My Before and My After were compared

**Check questions**

Teacher note: 1. What are the five steps of response? -> Stop, look, cut access, fix, record.
Teacher note: 2. Who remains responsible? -> You do.
Teacher note: 3. What does pausing scheduled tasks keep? -> Your data.
Teacher note: 4. What do you compare at the end of the course? -> My Before and My After: time, edits and quality.

**Keep in your work kit:** your incident worksheet, and your My Before and My After comparison.
