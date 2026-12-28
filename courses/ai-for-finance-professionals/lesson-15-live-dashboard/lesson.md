# Lesson 15: A Live Finance Dashboard

Goal: Build a private close review where every number shows its owner, source and refresh date.
Module: Management reporting

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://cdn.openai.com/pdf/fb4f4acc-843a-412a-aa40-115e16f00a9c/openai-on-openai-how-our-finance-team-uses-chatgpt-work.pdf and https://openai.com/index/chatgpt-for-your-most-ambitious-work/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Every close, Ramesh emails a deck. By the time the CFO opens it, a late posting has changed two numbers. Nobody knows which slide is current.

- **Site.** A Site is a private, interactive webpage that ChatGPT can build from the context in a task. OpenAI's finance team uses one for a dashboard, a report or an editable monthly close review. At the time of writing, Sites is in public beta and is not available on Free or Go plans, so check your own plan.
- **Contents.** For each metric, show the close-month actual, the plan and the variance in amount and percentage. OpenAI's prompt also asks for the approved outlook, the business driver, the section owner, a link to the source and when the report was last refreshed. Add editable commentary so each owner updates their own section.
- **Rules.** Keep the sources and rules attached to the Site. Actuals come from posted accounting results, the forecast comes from the approved model, and working scenarios stay separate. Keep the Site private until the reviewer approves access, and keep read, edit and sharing permissions separate.
- **Build when.** If an existing spreadsheet already does the job, keep it. OpenAI's team says to build a Site when a shared, editable review solves a problem the current materials do not. Claude users can ask for a dashboard in a project, and Anthropic says a shared dashboard loads data through each person's own connections by default.

**More detail**

- **What ChatGPT Work is.** OpenAI's page describes it as an agent that takes action across your apps and files. Sites let it turn work into an interactive site or web app, shared with a team or by URL.
- **The close Site.** In OpenAI's finance example, the Site is private and editable. It shows actuals, plan and forecast with variances, section owners, source links and refresh dates. Owners edit their own commentary.
- **Refreshing.** Next close, the team runs a refresh prompt against the existing Site and the current sources. A saved Skill can hold the process once it is settled.
- **No finished template.** OpenAI says a Site does not come as a finished template. Start from the close report the team already runs, then add views and commentary.
- **Check the audience.** Before approving wider sharing, confirm who the Site's audience is.
- **Admin controls.** OpenAI says admins can manage plugin and tool access and restrict sensitive actions. It also names a Compliance API that gives visibility into Work conversations.
- **Claude dashboards.** Anthropic says a dashboard fits when the team checks numbers throughout the close. Claude now calls Dashboards Claude Data, and it needs a paid plan and a data connector. Name the ledger as the source, not the export. Live sharing is a beta where viewers see results through your connection, so check each chart's query first.

**Deep dive**

- **Method.** List the five metrics people ask about at every close. For each, decide the source, the owner and the refresh day. Build the page only for those.
- **Worked example (made up).** Metric: Travel. Actual 46,000, plan 40,000, variance 6,000 or 15%. Owner: Operations lead. Source: ledger row link. Refreshed: day 3. The comment is by the owner, not by the AI.
- **Common mistake.** Building a page nobody asked for. If the spreadsheet already works, the new page adds work, not value.
- **Ask yourself.** Who needs to edit this, and who only needs to read it?
- **Red flags.** Stop if the page shows data to people who should not see it. Stop if a number on the page has no source link.
- **Stale text.** After each refresh, read the commentary next to the new numbers. Flag any sentence that no longer matches.
- **Variation: cash page.** A cash page shows opening balance, movements and closing balance. Each owner comments on their own movement.
- **Mini-exercise.** Sketch a made-up page with three metrics. For each, write the owner, the source and the refresh day. Mark who can edit.
- **Checklist.** Need proven, sources fixed, owners named, permissions separate, page private until approved, refresh day set, reviewer named.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Always; B. When a shared, editable review solves a problem the spreadsheet does not; C. Never; D. When the file has many tabs. Correct: B. Why: OpenAI's finance team keeps a spreadsheet that already does the job.

When should you build a Site instead of keeping your spreadsheet?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Sample rows: Revenue actual 5470000 against plan 5600000, variance -130000 (-2.3%). Operating cost cost centre 410 actual 667000 against budget 585000, variance +82000 (+14.0%). Cash at bank 487095. Each row must show owner, source and last refreshed. The Site must stay private and nothing may be published. If the learner cannot make a Site, accept a one-page table with the same columns. After the practice task, also ask the learner to repeat their My Before task from lesson 2 and save it as My After.

**Weak:** `Make me a finance dashboard.`

**Strong:** `Build a private monthly-close review for November from the table below. For each metric show actual, plan and variance in amount and percent. Add the owner, the source and when it was last refreshed. Add an editable commentary box for each owner. Mark sections that still need review. Keep working scenarios separate from the official forecast. Keep it private. Do not publish or change any source.`

**Your turn:** In a new chat without this course connected, run the strong prompt on the sample table. Check three things: the variance numbers against your own arithmetic, that every row shows owner, source and refresh date, and that it is private. If you cannot make a Site, ask for a one-page table instead, or use Claude Data if your paid plan and a data connector allow it. Paste a description of the result and your three checks.

**Hint if stuck:** Do not publish anything. Private is the right setting for practice.

**Course finish:** Open your My Before note from lesson 2. Do the same task again now, using what you learned, with made-up data. Save it as "My After". Write the minutes, the number of edits you made and one difference you see.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Variance amounts and percents were checked by hand
- Every row shows owner, source and refresh date
- Nothing was published
- My Before and My After were compared

**Check questions**

Teacher note: 1. What must each row show beside actual and plan? -> Variance, owner, source and last refreshed.
Teacher note: 2. Who approves access? -> A named reviewer.
Teacher note: 3. When do you keep the spreadsheet? -> When it already does the job.
Teacher note: 4. What do you compare at the end of the course? -> My Before and My After: time, edits and quality.

**Keep in your work kit:** your dashboard prompt and checklist, and your My Before and My After comparison.
