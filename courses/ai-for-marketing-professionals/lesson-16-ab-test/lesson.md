# Lesson 16: A Test You Can Learn From

Goal: Decide the rule before you see the result, and let the AI check the data but not make the final call.
Module: Measurement

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it.

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Tomas writes two subject lines for the launch email. Version A uses the approved line and Version B uses a line about fitting in a bag. The team sends both and waits. When the numbers arrive, B has more opens and A has more clicks, and everyone says their favourite won. Nisha asks a better question: what did we agree would decide it, before we sent anything?

- **Plan first.** Write the test plan first: what you change, what you expect and the result that will decide it.
- **Different angles.** Ask for versions that each test a different hook or tone, not near copies.
- **Read with checks.** Ask the AI to check the data first, then apply your rule exactly.
- **Next test.** Every result, even no clear winner, ends with one next test.

**More detail**

- **Assumptions.** The Claude Academy marketing guide says to ask Claude to state its assumptions so you can see where context may be missing.
- **Limits.** Its sample Monday readout asks Claude to say what the data cannot explain.
- **Check the numbers.** The guide says to check numbers against the reports before you present them.
- **Definitions file.** The Claude Academy sample readout uses a metric definitions file kept in a Drive marketing folder. Your test rule belongs in a file like that.
- **Label every number.** The same sample asks Claude to label each number with the report it came from.
- **Segments.** The feedback use case says some groups can be over or under represented, so ask for a breakdown by segment. Do the same for who received each email.
- **Open the real file.** The performance use case says to open the actual spreadsheet, since the chat preview leaves out formulas and formatting.

**Deep dive**

- **Do the sums.** A got 80 clicks from 2,000 sends, which is 4.0 percent. B got 70, which is 3.5 percent. The gap is 10 clicks. Your rule needs 20, so the plan already says run a follow-up test.
- **Timing is a trap.** A went out on Monday and B on Tuesday. A different day can change results, so the two are not a fair comparison.
- **Missing data has a direction.** B's click report is missing its last 12 hours. So B's true clicks are 70 or more, and A's small lead could shrink or vanish.
- **Opens are not the measure.** B had more opens, 560 against 500. But you agreed in advance that clicks decide. Stay with the agreed measure.
- **Chance.** With counts this size, a gap of 10 clicks is about the size of ordinary random swings. That is why the rule asks for a bigger lead.
- **Change one thing.** Only the subject line differed. If the body had also changed, you could not say why the result moved.
- **Write the outcomes.** Before you send, write what you will do if A wins, if B wins and if it is close.
- **Red flags.** Stop on a winner announced before the rule was written, on groups of different sizes or days, or on a result described with the word proves.
- **Common mistake.** Choosing the favourite after you see the numbers.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. The version the team likes; B. The rule written before sending; C. The version with more opens, whatever the plan said; D. The AI's opinion. Correct: B. Why: The decision rule is agreed before the result and applied as written.

What should decide the test?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Which subject line won?`

**Strong:** `Check this test. First list data problems: missing data, timing differences, and anything that stops a fair comparison, and say which way each could move the result. Then apply the decision rule exactly as written. Do not decide beyond the rule. Tell me which next test you would run and what it would change. Plan and results: [paste the plan and results]`

**What changed:** The strong prompt asks for data problems first, applies the written rule, forbids deciding beyond it, and asks for a next test.

**A rule for every result:** Read and evaluate every result before you use or share it. Decide for yourself before you read the AI's view.

**Your turn:** Run the strong prompt on the sample plan and results. List every data issue the AI found and every one it missed. Then say whether you agree with its view and why. Paste the AI's answer and your own one sentence decision.

**Hint if stuck:** Compare the two send days, then the note about B's click report. Which way does each issue push the result?

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Every data issue was listed, including any the AI missed
- The decision rule was applied exactly as written
- You wrote your own one sentence decision
- A next test was named

**Check questions**

Teacher note: 1. When do you write the decision rule? -> Before you send.
Teacher note: 2. The rule needs a lead of 20 clicks. A leads by 10. What now? -> Run a follow-up test.
Teacher note: 3. B's click report is missing 12 hours. What does that do to B? -> B's true clicks are 70 or more.
Teacher note: 4. Why does sending on different days matter? -> The day itself can change the results.

**Keep in your work kit:** the AI's data check and your one sentence decision.
