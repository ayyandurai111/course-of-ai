# Lesson 15: Reading Campaign Performance

Goal: Define your measures first, give the AI your context, and check the data before you trust a recommendation.
Module: Measurement

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it.

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Kenji pastes the first month's numbers into a chat and asks which channel is best. The AI says email is cheapest and suggests moving half of Instagram's budget to it. It does not mention that Instagram's conversion numbers stop two days early, and it does not ask whether a list of 20,000 subscribers can take that much extra spend. The answer was fast and confident, and it was built on a gap and on a channel that cannot grow that way.

- **Define first.** Write down how your team defines click-through rate, conversion rate and cost per result before the AI calculates anything.
- **Give context.** Give your target, any benchmark and how much budget you are allowed to move.
- **Ask what to do.** Ask for actions for the next period, not only a summary of the past.
- **Check the data.** Ask for missing or stale data first, then trace one important number back to its rows.

**More detail**

- **Context.** The Claude Academy campaign-performance use case says to give Claude your current and target metrics, plus industry benchmarks, so its recommendations are useful.
- **Actions.** The same page says to be explicit that you want actionable recommendations for next quarter, not only a historical summary.
- **Benchmarks.** It suggests Research for industry benchmarks, which returns a report with citations you can verify.
- **The real file.** It tells you to open the actual spreadsheet, not just the chat preview, to see formulas and formatting.
- **Messy data.** It says Claude can work with messy data, so upload it as it is and spend your effort collecting from every channel.
- **A report skill.** The Marketing plugin lists a /performance-report skill for a report with key metrics, trends, wins and misses, and prioritized recommendations.
- **Dashboard parts.** The use case page shows an Excel dashboard with a campaign overview, a channel analysis and a budget model.
- **Samples are samples.** The page says its sample results are illustrative, not benchmarks. Do not copy its numbers into your plan.

**Deep dive**

- **Do one by hand.** Cost per result is spend divided by conversions. Search ads: 960 divided by 72 is 13.33 euros. Do one yourself before you trust the AI's table.
- **Missing data has a direction.** If conversions are missing, the number of results is too low, so cost per result looks too high. The true cost can only be equal or lower.
- **What a fix would need.** Spend 900 euros and a target of 15 euros per result needs 60 conversions. You can only say whether a channel reaches that when the missing days arrive.
- **Cheap is not scalable.** A cheap channel may have a ceiling. An email list of 20,000 people has a fixed size, so extra spend may not find more buyers.
- **Do not fill gaps.** Filling missing days with an average turns a guess into a number that looks like data.
- **Ask what it cannot explain.** Ask the AI to say what the data cannot tell you. A good read ends with its limits.
- **Ask yourself.** Does this table tell me what to do on Monday, or only what happened?
- **Red flags.** Stop on a total that does not match its rows, a channel with fewer days than the others, a benchmark with no source, or advice with no limit on how much budget moves.
- **Common mistake.** Moving budget because of one metric in one table.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Makes it look lower than it is; B. Makes it look higher than it is, because fewer results are counted; C. Has no effect; D. Cancels out the spend. Correct: B. Why: Fewer counted results means a higher cost per result than the true one.

Instagram conversions are missing for the last two days. What does that do to its cost per result?

## Step 2: Demo and your turn
Teacher note: Show the weak prompt, then the strong one, and say what changed. Then give the task and stop. Hints only, never the finished work. If a feature is missing on the learner's plan, say so and use the manual practice. Never invent a menu or button. Use the sample data if the learner has no task of their own.

**Weak:** `Which channel is best?`

**Strong:** `Analyze the table below. Use these definitions exactly: click-through rate is clicks divided by impressions, conversion rate is conversions divided by clicks, cost per result is spend divided by conversions. Our target cost per result is under 15 euros and we can move up to a quarter of the total budget. First list any missing or incomplete data and say which way each gap could push the numbers. Then tell me which channels work, where to move budget, whether each channel has room to grow, and what the data cannot explain. Do not fill missing values. At the end, show your work for one cost per result: the exact rows and columns.`

**What changed:** The strong prompt fixes the definitions, adds the target and the limit, asks for gaps and their direction first, asks about room to grow, and demands one traced number.

**A rule for every result:** Read and evaluate every result before you use or share it. Repeat one calculation yourself.

**Your turn:** Run the strong prompt on the sample table. Then repeat one cost per result by hand and compare it with the AI. Say in one sentence whether you would move any budget today, and why. Paste the gap the AI found, its recommendation, your hand calculation and your sentence.

**Hint if stuck:** Check the notes under the table. Which channel has a gap, and which way does it push the number? Which channel has a size limit?

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Definitions, target and limit were given
- The AI listed the gap before its advice
- One cost per result was repeated by hand
- Your decision rests on complete data or says what is missing

**Check questions**

Teacher note: 1. What do you write before the AI calculates? -> Your definitions of the measures.
Teacher note: 2. What do you ask for besides a summary? -> Actions for the next period.
Teacher note: 3. How do you test one number? -> Ask the AI for the rows and repeat it yourself.
Teacher note: 4. Why might the cheapest channel not take more budget? -> It may have a size limit, such as a fixed email list.

**Keep in your work kit:** your performance read with your hand calculation.
