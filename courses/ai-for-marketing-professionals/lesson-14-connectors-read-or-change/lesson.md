# Lesson 14: Optional: Connect a Marketing Tool, Read or Change

Goal: A connected tool lets Claude look things up or change them, and you decide which one it may do and confirm before anything changes.
Module: Launch and tools

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it.

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Kenji connects the team's email tool so Claude can pull results without exports. It works well. Then he asks Claude to tidy up the old campaigns, and Claude proposes deleting six records. Nisha stops it. Looking up a campaign and deleting a campaign are different actions with different risks, and she wants every change to need a yes from a person.

- **A connector.** A connector gives Claude access to a tool your team already uses, so it can look up numbers instead of you exporting them.
- **Same access.** Claude works through your account, so it can reach what you can reach.
- **Read or change.** Looking something up is different from creating, editing or deleting. Sort each action before you allow it.
- **Approve.** Check your approval setting. Claude may ask before it saves a draft or changes a record, and a scheduled task can have its own setting.

**More detail**

- **Connectors.** The Claude Academy marketing guide gives examples such as HubSpot, Amplitude and Google Drive, and says that in each tool Claude has the same access you do.
- **Approvals.** The guide says that depending on your permission setting, Claude asks for approval before actions such as saving a draft or changing a record.
- **Scheduled tasks.** It adds that a scheduled task has its own approval mode and a new one may be set to act without asking, so open it after you create it and check the mode.
- **Admin.** On Team and Enterprise plans the guide says your admin chooses which connectors and plugins members can add.
- **A safe rule.** The guide's sample instructions end with: do not post or send anything.
- **What first.** The Claude Academy guide says to connect HubSpot and Amplitude first, then Google Drive. Other tools can be found by browsing connectors in Claude.
- **Design tools.** The guide also lists Canva as a connector for designs and templates.
- **Runs without a tool.** It says that if a connector needs your approval during a scheduled run, the run may wait for you or finish without that tool.

**Deep dive**

- **Three levels.** Read means look up. Draft means write something for you to review. Change means create, edit, delete or send.
- **Least access.** Connect only the tools you need and start with read tasks.
- **Delete is the hardest to undo.** Ask for a list of what would be deleted first. Never delete in the same step as the first request.
- **Practice data.** Test on made-up or test records before you touch real ones.
- **Write a stop rule.** Add a line to your request: if an action would change a record, stop and ask me first.
- **Keep a log.** Write down which actions you approved and when.
- **Worked example (made up).** Six requests: look up open rates (read), write a draft reply (draft), update a status field (change), delete six old records (change, ask first), list what would be deleted (read), send a campaign (change). Three are changes and need your approval.
- **Ask yourself.** What is the worst this action could do if I approve it without reading? Can I undo it?
- **Common mistake.** Approving a batch of actions without reading the list.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Look up the owner of a campaign; B. Show campaigns that start next month; C. Edit the end date of a campaign; D. Summarize how a campaign performed. Correct: C. Why: Editing a record changes it. The others only look.

Which action is a change and not a read?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Clean up our campaigns in the tool.`

**Strong:** `Using the connected tool, show me the campaigns that start next month and who owns each one. Only read. Do not create, edit, delete, post or send anything. If an action would change a record, stop and ask me first.`

**What changed:** The strong prompt limits the task to reading, bans changes, and adds a stop rule.

**A rule for every result:** Read and evaluate every result before you use or share it. Read the list of proposed actions before you approve.

**Your turn:** If you have a connector and your admin allows it, run the strong prompt on made-up or test data only and stop at the draft. If you do not, do the paper practice: write a campaign draft record as a table from the sample details, writing open for the end date, then mark each action in the sample action list as read or change. Paste your table and your marks.

**Hint if stuck:** Ask of each action: does it only look, or does it leave something different afterwards?

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Only made-up or test data was used
- Each action in the list is marked read or change
- The end date is marked open, not invented
- Nothing was changed, posted or sent

**Check questions**

Teacher note: 1. What access does a connected tool give Claude? -> The same access you have in that tool.
Teacher note: 2. Which is a change? -> Delete an old campaign record.
Teacher note: 3. What do you check after you create a scheduled task? -> Its approval mode.
Teacher note: 4. What line makes a request safer? -> If an action would change a record, stop and ask me first.

**Keep in your work kit:** your campaign draft table and your read or change marks.
