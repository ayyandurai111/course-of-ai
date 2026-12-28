# Lesson 6: Your First Task: The Task Loop

Goal: Run one task through brief, questions, steering and review, and catch anything Claude made up.
Module: Delegation and safety first

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/introduction-to-claude-cowork/the-task-loop

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Kavya hands an agent her meeting notes and says "make an action list." It asks two questions, starts, and then lists an owner for every item. She notices one owner name is not in her notes anywhere.

- **Brief.** A good brief names the deliverable, names the inputs, and adds any nuance Claude would not know, such as the scenarios you want.
- **Questions.** Claude may ask a question or two before it starts. These close gaps in what it knows, so answer them specifically.
- **Steer.** Watch the plan and progress. If it drifts to the wrong source, format or tone, interrupt. You can also stop the run, refine the prompt and start again.
- **Review.** Read the result like a draft from someone you trust but do not fully know. Check the goal, the facts, and anything you cannot trace to an input.

**More detail**

- **Upfront work.** The Academy says this feels like more upfront work than chatting, and the trade is fewer rounds of "can you also" later.
- **Source check.** It says to start by asking Claude which documents it pulled from, then check them yourself.
- **Warning sign.** A specific date, name or quote that you cannot trace to an input is a flag, not a feature.
- **Edit, do not restart.** If the draft is mostly right, tell Claude what to change. If it is wrong in a big way, the prompt was missing a key piece of context, so add it.
- **Watch for patterns.** The safety guide says you cannot validate every single command, so watch for patterns instead: files or sites you did not mention, or a task whose scope creeps beyond what you asked.

**Deep dive**

- **The loop.** Brief, answer, steer, review, then save what worked. The last step is what makes the next task faster.
- **Review in three passes.** First the goal. Then every number and name against the source. Then tone.
- **Worked example (made up).** Notes name three owners: Anil, Beena and Chitra. The result lists Dev. Dev is not in the notes, so it is invented. Ask Claude to write "owner not stated" instead.
- **Steer early.** A redirect in the first minute costs almost nothing. A redirect after the file is built costs a rebuild.
- **Common mistake.** Accepting the first result because it looks neat.
- **Write the answer key first.** Before you run the task, write what a right answer looks like. Then compare.
- **Ask for the gaps.** End the brief with: list anything you were unsure about.
- **Check dates and owners first.** They are the details most often invented.
- **Save a good brief.** When a brief works, keep it in your work kit and reuse it.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Keep it, it looks right; B. Ask it to say owner not stated and check against the notes; C. Delete the notes; D. Send it. Correct: B. Why: A name you cannot trace to an input is a flag.

Claude lists an owner who is not in your notes. What now?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan or country, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Make an action list.`

**Strong:** `Make an action list from the sample notes. For each item give owner and date. If the notes do not say, write "not stated". Do not guess.`

**A rule for every result:** Read and check every result before you use or share it. You stay responsible for what an agent does for you.

**Your turn:** Run the strong prompt on the sample notes in a new chat without this course connected. Check every owner and date against the notes. Paste the result and your list of anything that was not in the notes.

**Hint if stuck:** Read the notes first and write your own answer key.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The brief names deliverable, inputs and the not-stated rule
- Every owner and date was checked
- Invented items, if any, were listed

**Check questions**

Teacher note: 1. What three things does a good brief name? -> Deliverable, inputs and nuance.
Teacher note: 2. What do you do if Claude drifts mid-task? -> Interrupt and redirect.
Teacher note: 3. What is a flag in the result? -> A date, name or quote you cannot trace to an input.

**Keep in your work kit:** your task loop checklist.
