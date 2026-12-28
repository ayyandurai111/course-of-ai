# Lesson 9: Plugins: Your Team's Expertise

Goal: Explain what a plugin bundles, choose whether to install one, and check it before you trust it.
Module: Context and skills for the agent

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/introduction-to-claude-cowork/plugins-cowork-as-a-specialist and https://support.claude.com/en/articles/13364135-use-claude-cowork-safely and https://claude.com/changelog/also-shipped-december-7-2026

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Sanjay's team has five skills for month-end work and three tools they connect. A new joiner needs all of it on day one. Sanjay does not want to send eight separate instructions. He wants one thing the newcomer can install.

- **A bundle.** A plugin packages several skills built around a job, plus the connectors and helper subagents they depend on. A skill is one playbook and a plugin is several.
- **Two shapes.** One shape bundles a whole process with steps in order. The other bundles a team's most-used skills that do not depend on each other.
- **Start from a shelf.** Anthropic publishes plugins for common roles. You can install one, customize it for your team, or build your own. Check whether your admin already published one.
- **Trust check.** A plugin can widen what Claude can do. Check what permissions it asks for and stay with verified sources.

**More detail**

- **Where.** The Academy says to find plugins in Customize, then Plugins, install one and approve the connectors it uses. The December 7 2026 changelog says Enterprise plans now get one Plugins page that lists your own plugins first.
- **Customize.** After installing you can open Customize on the plugin and work with Claude to adapt it, for example by giving it your own past examples.
- **Setup interview.** The Academy says typing /setup-claude starts a short interview and Claude suggests a plugin for your work.
- **Safety guide.** The Help Center safety guide says plugins bundle skills, connectors and subagents, so installing one can widen Claude's scope a lot. Local servers inside a plugin run on your computer with the permissions of any program, and on Enterprise an organization can scan skills and plugins when installed.
- **Verified sources.** The safety guide advises sticking to verified extensions from the Claude Desktop directory and carefully evaluating the permissions any extension or plugin requests before installing.
- **Scope grows.** It also says that because a plugin bundles skills, connectors and sub-agents, installing one can significantly expand Claude's scope of action.

**Deep dive**

- **Five questions before installing.** Who published it? Which connectors does it ask for? Do they read or change things? Can I test it on sample data? Who in my team owns it?
- **Start with one skill.** Most teams start with one skill, then add. When there are three or four skills and the connectors that matter, it is worth sharing.
- **Worked example (made up).** Plugin A reads a sheet and drafts a summary. Plugin B changes records in a finance tool. Install A first on sample data. Treat B as a change tool and ask for approval on each action.
- **Customize with examples.** A generic plugin uses a generic version of your work. Your own templates make it fit.
- **Common mistake.** Installing a plugin because it sounds useful, without reading what it connects to.
- **Owner and review date.** Write who owns each plugin and when you will review it.
- **Remove what you do not use.** Fewer plugins means less to worry about.
- **Match connectors to tasks.** Read each connector line by line and match it to a task you really have.
- **Trial on sample data first.** Never run a plugin on real customer data for the first time.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Several skills plus the connectors they need; B. Only one sentence; C. A password; D. A monitor. Correct: A. Why: A plugin packages skills, connectors and subagents around a job.

What does a plugin bundle?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Install something that helps with finance.`

**Strong:** `Before I install this plugin, list which connectors it asks for, which of them can change data, and what I should test first on sample data.`

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Read the three sample plugin descriptions. For each, write what it reads, what it could change, and whether you would install it for a team and why. Then write your own five-question checklist. Paste both.

**Hint if stuck:** Look at the connectors first.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Each plugin has a read and change list
- A decision with a reason is written
- The checklist has five questions

**Check questions**

Teacher note: 1. How is a plugin different from a skill? -> It bundles several skills with connectors.
Teacher note: 2. Name one trust check. -> Which connectors it asks for.
Teacher note: 3. Where do you find your organization's own plugins? -> In the plugins area, where your admin may have published some.

**Keep in your work kit:** your plugin checklist.
