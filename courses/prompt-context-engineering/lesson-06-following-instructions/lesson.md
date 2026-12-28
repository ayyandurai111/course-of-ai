# Lesson 6: When AI Follows Instructions Well

Goal: Always check that the instruction was followed.
Module: How AI works

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/ai-capabilities-and-limitations/steerability

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Priya asks for a "short and nice" reply. She gets eight lines. Her idea of short was two.

- **Vague.** Words like short or nice mean different things to different people.
- **Clear.** A clear instruction can be checked, such as two sentences.
- **Reason.** Giving the reason helps the model handle cases you did not list.
- **Check.** Always check that the instruction was followed.

**More detail**

- **Pattern, not mind.** Claude Academy says the model follows instructions by extending patterns in text, not by understanding like a person. So there can be a gap between what you meant and what you get.
- **Tight control.** Control is strongest with short, concrete instructions you can check, such as a format, a length limit or a named role.
- **Loose control.** Control is weakest with long chains of reasoning, vague requests and work that needs exact numbers or logic.
- **Three failures.** Small early mistakes can grow through later steps. An instruction can be met by its letter but not its purpose. Arithmetic can be unreliable.
- **State the goal.** If a literal answer is useless, say what you are really trying to achieve. The course says repeating the same instruction more forcefully does not close the gap.
- **Add a checkpoint.** For a task with several linked steps, ask the AI to stop and show the result of step two before it goes on.

**Deep dive**

- **Method.** Write the goal in one sentence, then the rules you can count, such as two sentences, a table with three columns or five bullets.
- **Worked example (made up).** Priya asks "make it shorter" and gets a shorter text with the same muddle. She tries again: "The reader has 30 seconds. Give the decision first, then two sentences of reason."
- **Common mistake.** Asking for the format only, such as "a table", and never saying what the table is for.
- **Ask yourself.** Can I count or see whether this instruction was followed?
- **Red flags.** A correct-looking answer that does not help you, or a total that is wrong after several steps.
- **Variation: calculations.** For a sum with many steps, ask for each step shown and check the numbers yourself.
- **Mini-exercise.** Ask for a reply in exactly two sentences. Count them. Then add your goal and compare the two replies.
- **Checklist.** Goal stated, rules countable, checkpoint added for long tasks, result checked.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Make it nice; B. Reply in two sentences and end with the next step; C. Do your best; D. Not too long please. Correct: B. Why: You can count sentences and look for the next step.

Which instruction is easiest to follow and check?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only.

**Weak:** `Reply to this complaint, short and nice.`

**Strong:** `Reply to this complaint in two sentences. First say sorry for the delay, then give the new date: 5 March. The customer is upset, so no jokes.`

**Your turn:** Write the same request in a vague way and a clear way. Run both in new chats. Paste prompts and replies.

**Hint if stuck:** Turn each feeling word into something you can count or see.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Every instruction can be checked
- A reason was given
- Both replies were compared

**Check questions**

Teacher note: 1. Rewrite "make it brief". -> Give a number of sentences or words.
Teacher note: 2. Why add a reason? -> It guides unlisted cases.
Teacher note: 3. What if one rule is ignored? -> Restate it clearly and check again.

**Keep in your work kit:** three of your vague words with clear versions.
