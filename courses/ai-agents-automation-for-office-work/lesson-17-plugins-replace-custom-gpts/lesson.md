# Lesson 17: Replace a Custom GPT: Plugins and Skills

Goal: Rebuild one repeated job as a ChatGPT plugin, skill or project and test it before you share it.
Module: Automation and proactive agents

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://help.openai.com/en/articles/20001256-plugins-in-chatgpt and https://help.openai.com/en/articles/8554407-gpts-in-chatgpt

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Karthik had a custom GPT that wrote follow-up emails in his company style. In December 2026 it stopped working for most accounts. His instructions still matter. He writes them down again, picks the right home for them and tests them with three old emails.

- **What changed.** Custom GPTs were retired on December 11, 2026 for most accounts. Some workspaces have until February 28, 2027.
- **Plugin.** A plugin can hold skills (saved instructions), connected apps, or both.
- **Build.** Plugin Creator helps you make one: describe the job in a chat that starts with @plugin-creator.
- **Test.** Try it on real past examples and check any action it takes before you share it.

**More detail**

- **Where to find them.** Open Plugins in the ChatGPT sidebar. The directory is on all plans, but what you can install depends on plan, role and region.
- **Skills access.** The Help Center says personal Skills are on Business, Enterprise, Healthcare and Edu plans, so check your own account.
- **Sharing.** New workspace plugins start private. Business and Enterprise users can share them inside the workspace.
- **Apps keep their rules.** A plugin cannot open anything that your connected account is not allowed to open.

**Deep dive**

- **Pick the home.** Fixed way of doing a job: skill or plugin. Ongoing work with files: project. One-time job: a normal chat.
- **Write the skill.** When to use it, the steps, the output shape, two good examples, and what never to do.
- **Three-case test.** An easy case, a messy case and a case with missing facts. It should ask or mark the gap, not invent.
- **Keep a copy.** Save your instructions as your own document, so a product change does not take them away.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Skills, connected apps, or both; B. Only pictures; C. Only your password. Correct: A. Why: A plugin packages instructions and apps for a job.

What can a ChatGPT plugin contain?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `@plugin-creator make an email helper.`

**Strong:** `@plugin-creator Make a follow-up email plugin. Steps: read my meeting notes, list agreed actions with owner and date, draft an email under 120 words. If a date is missing, ask me. Never send the email.`

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Write your skill on one page and test it with the three sample cases. If you cannot create plugins, save the page as project instructions and test it there. Paste your page and what failed.

**Hint if stuck:** If it invents a date, add one rule about missing dates and test again.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The page says when to use it and what never to do
- All three cases were tried
- You kept your own copy

**Check questions**

Teacher note: 1. What do you do when a fact is missing? -> Ask or mark it, never invent
Teacher note: 2. Do all plans have personal Skills? -> No, check your own account
Teacher note: 3. Who checks before sharing? -> You

**Keep in your work kit:** your one-page skill.
