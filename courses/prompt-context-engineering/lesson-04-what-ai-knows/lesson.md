# Lesson 4: What AI Knows and What It Does Not

Goal: It can still sound sure when it does not know.
Module: How AI works

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/ai-capabilities-and-limitations/knowledge

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Fathima asks an AI about her company's leave rule. It gives a confident answer. Her company has a different rule.

- **Training.** A model learns from a large amount of text collected up to a certain date.
- **Not yours.** It does not know your private company rules unless you give them.
- **Not new.** Recent changes may be missing unless the app searches for them.
- **Still talks.** It can still sound sure when it does not know.

**More detail**

- **Only what it saw.** Claude Academy says a model knows only what it saw in training. By default it cannot look things up live, and its knowledge stops at a cutoff date.
- **Good coverage.** A better question than "does it know this?" is how well the topic appeared in its training material. Topics that appeared often and in a steady way are strong.
- **Weak spots.** Topics that are rare, newer than the cutoff, niche, local or argued about are weaker. Your own office rules are a good example.
- **Typical failures.** The course lists old information, uneven coverage, a built-in idea of what counts as normal, and losing track of where a fact came from.
- **Filling gaps.** Web search, retrieval from documents, connected tools and other tools can bring in facts the model never trained on.
- **Outsider test.** The course exercise asks one question on a mainstream topic and one on a niche topic. It also asks about a recent change in your field and notes whether the AI admits its cutoff.

**Deep dive**

- **Method.** Sort your task into two piles: facts the AI can know, and facts only you or your company hold. Paste the second pile into the prompt.
- **Worked example (made up).** Fathima pastes her company's leave policy (made up: 24 days a year, carry over 5). Now the AI answers from that text. She also asks it to quote the line it used.
- **Common mistake.** Taking a confident tone as proof. The AI sounds the same when it is right and when it is guessing.
- **Ask yourself.** Could this rule be different in my company, my country or after last year?
- **Red flags.** Be careful with local rules, new rules and your own policies. Check the real document.
- **Variation: customers.** For a question about one customer, paste the customer's own record (made up) instead of asking the AI what it knows.
- **Mini-exercise.** Write two questions about your job: one mainstream, one very local. Compare how sure the AI sounds in each answer.
- **Checklist.** Is the fact private, local or new? If yes, supply the text and check against it.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. It dislikes leave rules; B. Leave rules are secret codes; C. It only answers in short lines; D. It has not seen your company's rule. Correct: D. Why: Give it the rule text, or check the real policy.

Why can the AI be wrong about your leave rule?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only.

**Weak:** `What is our leave rule?`

**Strong:** `Here is our sample leave rule: [paste]. Using only this text, how many days can a new joiner take? If it is not stated, say "not stated".`

**Your turn:** Ask five questions from your field: general, recent and company-only. Mark each answer right, wrong or cannot check. Paste your table here.

**Hint if stuck:** A company-only question should end in "not stated" when you give no text.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Five questions were tried
- Each was marked and checked against a real source
- A company-only gap was found

**Check questions**

Teacher note: 1. Which question is risky without your text? -> A company-only one.
Teacher note: 2. Does a sure tone prove it is right? -> No.
Teacher note: 3. What can you add to stop guessing? -> The source text and a "not stated" rule.

**Keep in your work kit:** a list of topics where you must always give the source.
