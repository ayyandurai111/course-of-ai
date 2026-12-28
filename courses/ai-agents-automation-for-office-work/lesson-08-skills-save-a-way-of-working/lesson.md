# Lesson 8: Skills: Save a Way of Working

Goal: Turn one repeated process into a skill and test it with a new example.
Module: Context and skills for the agent

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/introduction-to-claude-cowork/file-document-tasks

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Nandini writes the same weekly status report every Friday. Each time she explains the layout, the tone and the checks again. She is tired of retelling it, and a new colleague asks how she does it.

- **A playbook.** A skill is a reusable playbook that teaches Claude how to do one kind of work your way. When a task matches, Claude loads it, or you can ask for it by name.
- **Four parts.** A skill can hold instructions, assets such as templates, references such as examples of good work, and scripts for steps that must run the same way each time.
- **Build with Claude.** Tell Claude which repeated process you want to save. It asks what the skill should do, when it should apply and what good looks like, then makes the files.
- **Change it by asking.** If the skill needs a fix, tell Claude the correction and ask it to update the skill, then save it.

**More detail**

- **Instructions file.** The Academy calls the instructions file SKILL.md and says to write it like a runbook for a new colleague, specific enough that they can do the work.
- **Use what is needed.** Some skills are only instructions. Others have all four parts. Include what the work needs and nothing more.
- **Works in projects.** A skill you build shows up whenever its task comes up, including inside a project.
- **Skill or project.** A skill saves a method. A project saves a workspace.
- **Scanning.** The safety guide says that on the Enterprise plan an organization can turn on skill scanning to check skills and plugins for malicious content when they are installed.

**Deep dive**

- **Pick a repeat.** Good candidates have fixed steps and a fixed output shape. A weekly report is better than a one-off letter.
- **Write what to do when data is missing.** Add a line: if the sample does not say, write "not stated". This stops invention.
- **Test with a new example.** A skill that only works on the example you built it from is not tested yet.
- **Worked example (made up).** Steps: list wins, list blockers with owners, list next week's three tasks, one-page maximum, "not stated" for gaps.
- **Common mistake.** Saving a skill that mixes two jobs. Give each skill one job.
- **Name it by the job.** Weekly status report, not Report 2.
- **Add what to avoid.** One line on what not to do helps Claude avoid it.
- **Test with missing data.** Run the skill with one input removed and check it says not stated.
- **Keep a version note.** Write what you changed and why, so you can undo a bad change.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. A one-time birthday wish; B. A weekly report with fixed steps; C. A question you will never ask again; D. Reading a password. Correct: B. Why: Skills pay off when the steps repeat.

Which task is the best candidate for a skill?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Make my report like last time.`

**Strong:** `Skill: weekly status report. Steps: wins, blockers with owner, next three tasks. One page maximum. If something is not in the notes, write "not stated".`

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Write the steps of one repeated task of yours as a skill, ask your AI to apply them to the sample notes, then fix one weak step. If your app has no skills feature, save the steps as a note and paste them into the chat. Paste your steps and the output.

**Hint if stuck:** Write steps a new colleague could follow.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Steps are clear and in order
- A line handles missing information
- It was tested and one step was improved

**Check questions**

Teacher note: 1. What does a skill contain at minimum? -> Instructions for the task.
Teacher note: 2. Why test with a new example? -> To find weak steps.
Teacher note: 3. How is a skill different from a project? -> A skill saves a method, a project saves a workspace.

**Keep in your work kit:** your first skill, or your saved steps.
