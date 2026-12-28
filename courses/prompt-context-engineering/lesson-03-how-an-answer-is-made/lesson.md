# Lesson 3: How an AI Answer Is Made

Goal: So the same question can bring a different answer.
Module: How AI works

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/ai-capabilities-and-limitations/next-token-prediction

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Ravi asks for a subject line for a holiday notice. He asks again and gets a different one.

- **Your words.** The model reads your words first.
- **Next piece.** It writes the answer one small piece at a time, called a token.
- **A choice.** For each piece several choices can fit, and it picks one.
- **Answer.** So the same question can bring a different answer.

**More detail**

- **Like autocomplete.** Claude Academy compares a generative AI to a very advanced autocomplete rather than a search engine. It writes one word at a time, based on what usually follows what.
- **One cause, two effects.** The same way of working gives smooth, fluent writing and also made-up content. You cannot have one without a risk of the other.
- **Details at risk.** Made-up content gathers in specific details such as names, dates, citations, statistics, URLs and quotes. The more exact a claim is, the more it needs checking.
- **Familiar or new.** Tasks that match patterns the model has seen often, such as summarizing or reformatting, go well. New or thin topics go less well, as does any job that needs true facts told apart from true-sounding ones.
- **Verification test.** The course exercise asks for five checkable details, such as sources, an author and a figure. You check each one and score the result out of five. Then you repeat the request in a fresh chat and compare what changed.

**Deep dive**

- **Method.** When wording matters, ask for three versions, pick the best parts and edit them yourself. Different answers are a feature here.
- **Worked example (made up).** Ravi asks three times for a holiday notice subject line and gets 3 different lines. He joins the first half of one with the date from another. The final line is his choice, not luck.
- **Common mistake.** Asking the same question again and again hoping for the one right answer. If the facts matter, give them in the prompt instead.
- **Ask yourself.** Is this task about style, where many answers are fine, or about a fact, where only one answer is right?
- **Red flags.** Be careful when the answer has an exact name, date or figure that you did not provide. Check it before you use it.
- **Variation: reports.** For a number in a report, paste the number yourself and ask the AI only to write around it.
- **Mini-exercise.** Ask for a subject line twice in two fresh chats. Write down what stayed the same and what changed.
- **Checklist.** Exact details found, each checked against a source, and the final wording chosen by you.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. The first answer was deleted; B. It saves answers and takes turns; C. It builds the answer piece by piece and can pick differently; D. Your internet changed the words. Correct: C. Why: Each pick shapes the rest of the answer.

You asked twice and got two versions. What explains it best?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only.

**Weak:** `Write a holiday notice.`

**Strong:** `Write a notice to all office staff. The office is closed on 14 January and opens on 18 January. Friendly tone, under 60 words. Add no other dates.`

**Your turn:** Run a weak prompt in three new chats, then a strong one in three new chats. Paste everything here and say which set differed more.

**Hint if stuck:** Who reads it, what must be in it, how long?

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Both sets were compared
- Any made-up detail was spotted
- What stayed the same was named

**Check questions**

Teacher note: 1. Why can two answers differ? -> The model can pick different pieces.
Teacher note: 2. A date you never gave appears. What do you do? -> Check it or remove it.
Teacher note: 3. What makes answers more alike? -> Clear facts, reader and length.

**Keep in your work kit:** your strong prompt with the facts left blank.
