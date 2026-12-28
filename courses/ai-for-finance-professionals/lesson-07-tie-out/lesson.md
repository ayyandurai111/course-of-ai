# Lesson 7: Checking the Numbers: Tie Out Before You Trust

Goal: Fix the source of truth first, then tie every figure to it before anything goes out.
Module: Foundation and spreadsheets

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://cdn.openai.com/pdf/fb4f4acc-843a-412a-aa40-115e16f00a9c/openai-on-openai-how-our-finance-team-uses-chatgpt-work.pdf and https://academy.claude.com/tutorials/getting-started-with-claude-for-finance

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Ramesh's board pack is ready. Then the ledger shows a late invoice. The model, one slide and the memo no longer agree, and nobody knows which one is right.

- **Source.** Decide the source of truth before you compare. OpenAI's finance team treats posted accounting results as the source of truth for closed periods, and the approved forecast model for forecast periods. Write this rule in your prompt so the AI does not choose a winner by itself.
- **Same basis.** Confirm that every file uses the same period, entity or consolidation scope, currency and units, and forecast version. OpenAI's review prompt does this before it compares a single number. Many differences are only a different basis, such as rupees against thousands.
- **Order.** Check in a fixed order. Anthropic's guide says to match the total to the export before you read any explanation, then compare each figure with the row it cites, then compare each explanation with the reason you already know. If the total is wrong, the explanation above it is not worth reading yet.
- **Verdict.** Ask the AI to separate a late posting from a true mismatch, and to give a GO or NO-GO with the reason first. OpenAI's prompt also asks for source links, a Finance owner for each issue, and read-only work, so nothing is edited, sent or shared. After the owners correct the files, rerun the review. The package moves only on GO and after the team approves.

**More detail**

- **Read-only review.** In OpenAI's example, the team reviews the model, the board presentation and the revenue memo against posted actuals and the current approved forecast. The review only reads. It changes nothing.
- **Name the place.** OpenAI's review names the affected model cell, slide or memo passage for each issue. Then the owner knows where to fix.
- **What it caught.** In the example, the review found a late June actual in NetSuite that was newer than the model figure. It also found an outdated H2 forecast in the revenue memo. After the owners corrected both and the review ran again, it returned GO.
- **Check every link.** OpenAI's checks include looking at each flagged number against the current source and opening each source link.
- **Reread after changes.** After corrections, reread the latest files and run the comparison again. Send any commentary that new numbers affect back to its owner.
- **Board update after GO.** Once the review returns GO, the same task can draft a short update. It covers changed numbers, their causes, the outlook and decisions for leadership.
- **Use approved sources.** OpenAI says to use only files the team is allowed to use, or connections approved by the workspace admin or data owner.

**Deep dive**

- **Method.** Write four lines first: period, entity, currency and units, forecast version. Check that all files agree. Then compare numbers, then commentary.
- **Worked example (made up).** Ramesh's model shows revenue 4,820 and the ledger shows 4,905. The difference is 85. A late invoice of 85 was posted on the 3rd. It is a late posting, not an error, so the model needs a refresh.
- **Common mistake.** Comparing the numbers before checking units. A difference of exactly 1,000 times is a unit problem, not a business problem.
- **Ask yourself.** For each difference, can I name the source of truth that settles it? If not, ask the owner.
- **Red flags.** Stop if two files use different forecast versions. Stop if the AI proposes to edit a file during a review.
- **Write the verdict first.** Put GO or NO-GO and the reason at the top of the review note. A reader who stops after one line still gets the answer.
- **Variation: monthly pack.** The same steps work for a lender report. Replace the board deck with the lender pack and keep the same order.
- **Mini-exercise.** Take two made-up numbers that differ. Write one line for each of these: late posting, different basis, true mismatch. Decide which it is.
- **Checklist.** Basis matched, sources named, differences traced, verdict written, owners assigned, rerun after fixes, approval recorded.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Which number looks better; B. Which source is the source of truth for that period; C. Let the AI choose; D. Change the model quietly. Correct: B. Why: Without a source of truth you cannot say which number is wrong.

A number in the model does not match the ledger. What do you settle first?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Planted in the sample: (1) Services revenue is 470000 in the model but 620000 in the ledger. The difference is 150000, invoice INV-9001 dated 29 Nov and posted 6 Dec, so it is a LATE POSTING. (2) The memo says product sales 4580000 but the ledger says 4850000, digits swapped, a TRUE MISMATCH. (3) The memo uses the H2 product forecast 29000000 from version 2, but the approved version 3 is 31500000, a STALE FORECAST. Model total 5320000 against ledger total 5470000. Expected verdict: NO-GO.

**Weak:** `Check if the numbers are right.`

**Strong:** `We just closed November. Compare the model summary, the memo text and the ledger export below. For a closed month, treat the ledger as the source of truth. First confirm they use the same period, entity, currency and units. Flag anything that does not tie. Separate a late posting from a true mismatch, and name the source and the owner for each issue. Give a GO or NO-GO first, with the reason. Work read-only. Do not edit anything.`

**Your turn:** Run the strong prompt with the three sample sources in a new chat without this course connected. Then do the first check by hand: does the ledger total equal product sales plus services? Paste the AI's verdict and your own check.

**Hint if stuck:** Read the dates. One difference is only a late posting.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The source of truth was named in the prompt
- The late posting and the true mismatch were kept apart
- The total was checked by hand first

**Check questions**

Teacher note: 1. Which source wins for a closed month? -> Posted accounting results.
Teacher note: 2. Late posting or true mismatch: what is the difference? -> A late posting is a right number that arrived after the file was built; a true mismatch is a wrong number.
Teacher note: 3. When does the package go? -> Only after a rerun returns GO and the team approves.

**Keep in your work kit:** your tie-out checklist.
