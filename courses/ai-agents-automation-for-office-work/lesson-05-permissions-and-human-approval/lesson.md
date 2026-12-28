# Lesson 5: Permissions and Human Approval

Goal: Write rules for what an agent may do on its own, what it must ask first, and what it must never do.
Module: Delegation and safety first

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork and https://support.claude.com/en/articles/13364135-use-claude-cowork-safely and https://academy.claude.com/courses/introduction-to-claude-cowork/permissions-usage-choosing-your-model

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Rohan asks an agent to tidy a shared folder. It does a good job. Then he asks it to send the summary to the whole team, and it proposes to do that too. Rohan realises he never decided which actions he was happy to leave to the agent.

- **Read or act.** Read tools let Claude look at things. Write tools let it act, such as creating an invite, deleting a file or clicking. Acting carries more risk, so it deserves more oversight.
- **Three rules.** Before you delegate, sort every action into three groups: it may do this on its own, it must ask me first, or it must never do this.
- **Choose a mode.** Claude has settings that decide how often it checks with you: ask for each action, keep working with automatic safety checks, or skip approvals. The names change between versions, so read your own screen.
- **Stay close.** For work with real consequences, such as messages sent as you, money or important files, stay close and review what Claude does.

**More detail**

- **The labels.** The Help Center says the new message box offers Auto and Manual, and an older name for Manual was Ask before acting. Skip all approvals was formerly called Act without asking. Your screen may show any of these.
- **Auto is not perfect.** The article says Auto mode reviews actions before they run but can miss risky actions. To approve every action yourself, use Manual.
- **Always ask.** You can set a particular connector tool, such as one that sends email, to Always ask, and Claude is built to ask before each use.
- **Deleting.** By default Claude asks before permanently deleting files in folders you connected. The Help Center notes this does not cover files a task keeps for itself, and the safety guide says it does not cover computer use.
- **When to switch to Manual.** The safety guide says to use Manual when the task touches sensitive files or accounts, when you use a new tool or site for the first time, or when a mistake would be hard to undo.
- **Screening limits.** In Automatically approve mode Claude reviews each action for safety before it runs, but connector tools you set to Always allow are not screened unless the connector marks the tool as destructive.
- **Computer use.** The safety guide says computer use has no sandbox between Claude and your screen, and deletion protection does not cover it. Claude asks for permission before it uses each application.
- **Not zero.** Anthropic states that even with its safety measures, the chance of an attack is still not zero.

**Deep dive**

- **Sort by undo.** Ask of each action: if this is wrong, can I undo it in one minute? Easy to undo can run on its own. Hard to undo must ask. Impossible to undo is never.
- **Least access.** Connect only what the task needs. A dedicated working folder is safer than your whole documents folder.
- **Worked example (made up).** Read the sheet: on its own. Draft the email: on its own. Send the email: ask first. Delete the old sheet: never.
- **Approval fatigue.** If you approve forty prompts a day you will stop reading them. Keep the ask list short and serious.
- **Common mistake.** Setting no rules and discovering them after something is sent.
- **Rule card format.** Three columns: on its own, ask me first, never. Keep it to one page.
- **Per-tool rules.** Give each tool its own row. Reading a sheet and sending mail are different tools with different rules.
- **Review the rules monthly.** As you trust a task, move one action from ask to on its own. Move only one at a time.
- **Test your rules.** Give the agent sample data that tempts it to break a rule, and see whether it asks.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Skip all approvals to save time; B. Use a setting that asks first and stay close; C. Turn on every connector; D. Schedule it and leave. Correct: B. Why: Sending is hard to undo, so ask first and review.

A task will send messages to customers. What should you do?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Handle my inbox.`

**Strong:** `Read the sample inbox and draft replies. You may read and draft on your own. Ask me before sending anything. Never delete anything.`

**What changed:** The strong prompt names what Claude may do alone, what needs a yes, and what it must never do.

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Sort the ten sample actions into "on its own", "ask me first" and "never". Then write one strong prompt using your three rules for a task from your own work. Paste your sorting and your prompt.

**Hint if stuck:** Ask: can I undo this in one minute?

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- All ten actions are sorted
- No hard-to-undo action is in the on-its-own group
- The prompt has all three rules

**Check questions**

Teacher note: 1. What is the difference between a read tool and a write tool? -> Read looks, write acts.
Teacher note: 2. Why can Auto mode still be risky? -> Its automatic check can miss risky actions.
Teacher note: 3. Name one moment to switch to Manual. -> A new tool, sensitive files, or a hard-to-undo action.

**Keep in your work kit:** your three-rule card.
