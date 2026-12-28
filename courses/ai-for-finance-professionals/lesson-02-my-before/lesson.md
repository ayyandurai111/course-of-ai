# Lesson 2: Your Finance Work, With an AI Helper

Goal: When you give your own sources and rules, the answer can fit your finance work.
Module: Introduction

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/tutorials/getting-started-with-claude-for-finance and https://openai.com/academy/finance/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Anitha pastes three lines of budget against actual into an AI chat and types "write variance commentary". The reply is neat. It says Travel rose because of more client visits and higher fares. Nobody told the AI that. It guessed.

- **Numbers.** The AI can read the numbers you paste. It cannot know why they moved. The reason sits with the budget owner, in an approval or in last month's note, and it is not in the table.
- **Guesses.** When a reason is missing, the AI fills the gap with a likely story. A reviewer then reads a smooth explanation that nobody confirmed. Tell it what to write instead: the word "To confirm" next to the line.
- **Rules.** Give the AI your own rules in the prompt. These are your materiality line, your sign rule and your format. Anthropic's finance guide puts such rules in project instructions, for example that a variance is material when it is over 10% or $10,000.
- **Sign-off.** The AI drafts and you decide. OpenAI's finance guide says ChatGPT does not replace finance judgment, and Anthropic's guide says you and your reviewer sign off. So every draft needs a named person who checks it before it goes out.

**More detail**

- **Your own access.** Anthropic's finance tutorial says Claude works through your own account. In each connected tool it has the same access you have.
- **Test on a closed month.** The tutorial suggests a first run on a month you already closed, where you know the reasons. Leave that month's approved commentary out of the project.
- **Check in order.** The tutorial gives an order: match totals to the export, then each figure to its cited row, then each explanation to the reasons you know.
- **Sign rule example.** The tutorial's example setting says a positive variance on an expense line is unfavorable. It is an example, so set your own.
- **Sharing a project.** The tutorial says sharing a project needs a Team or Enterprise plan. Anyone it is shared with can open its files, so leave out sensitive data such as payroll.
- **Unattended tasks.** The tutorial warns against scheduling tasks that touch sensitive files, because they run without you watching.
- **Real source material.** OpenAI's finance page says results are strongest when ChatGPT works from real source files and a specific, data-based request. That page does not cover data privacy, so check privacy rules separately.

**Deep dive**

- **Method.** Before you prompt, write three lines: the numbers you will paste, the rules you will state, and who signs off. If one line is empty, fix that first.
- **Worked example (made up).** Anitha pastes Travel: budget 40,000, actual 46,000. That is +6,000, or +15%. With her rule "material over 10% or 5,000", it is material. She asks for "To confirm" next to the reason.
- **Common mistake.** Asking for commentary and reading only whether it sounds good. A smooth text can hide a reason nobody gave. Look for every "because" and ask where it came from.
- **Ask yourself.** For each sentence in the draft: did I give this fact, or did the AI add it? Mark the added ones "To confirm".
- **Red flags.** Stop and check if the reply names a customer, a project or a cause you never mentioned. Also stop if the numbers in the text differ from your table.
- **Variation: cash summary.** The same idea works for a cash note. Give the opening balance, the movements and your rule for what is large. Ask the AI to leave the cause blank when you did not give one.
- **Name the reviewer.** Write the reviewer's role at the top of every draft, for example "Reviewer: Controller (made up)". A draft with no named reviewer is not ready.
- **Mini-exercise.** Take one line from the sample numbers. Write your own rule for it and two reasons you do not know. Ask the AI to draft one sentence and mark the unknown reasons.
- **Checklist.** Before sending a draft: numbers match the table, every reason is yours, rules are stated, reviewer is named.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. The AI read her manager's email; B. The AI had the numbers but not the reasons, so it guessed; C. Her table was too short; D. The AI was switched off. Correct: B. Why: Without a reason in the data, the AI writes what usually appears in such notes.

Why did Anitha's commentary contain reasons nobody gave?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only.

**Weak:** `write variance commentary`

**Strong:** `Here are Travel, Software and Marketing, budget against actual for November (made up). Draft variance commentary for my manager. Explain only what the numbers show. For any reason I did not give, write "To confirm". Keep it under 120 words.`

**Your turn:** Think of one finance task you repeat every month, such as variance notes, a cash summary or a close update. Open a new chat without this course connected, ask for it the way you would today, and save the prompt and answer as "My Before". Use made-up numbers. Paste both here.

**Hint if stuck:** No task in mind? Use the sample numbers.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- A real finance task was used
- The prompt and answer are both saved
- Only made-up names and numbers are used

**Check questions**

Teacher note: 1. What can the AI not know by itself? -> Why the numbers moved.
Teacher note: 2. Why keep My Before? -> To compare it at the end of the course.
Teacher note: 3. What should your practice data be? -> Made up.

**Keep in your work kit:** the My Before note.
