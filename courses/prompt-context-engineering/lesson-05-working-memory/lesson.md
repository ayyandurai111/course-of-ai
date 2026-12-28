# Lesson 5: The Working Memory of a Chat

Goal: A fresh chat with only the needed parts often works better.
Module: How AI works

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/courses/ai-capabilities-and-limitations/working-memory

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Arun pastes a long report and asks twenty questions. Late in the chat, the answers start to miss details.

- **Your text.** Everything in a chat, your files and the replies, takes up space.
- **Window.** The space the model can read at once is called the context window.
- **Crowded.** In a very long or crowded chat, details can be missed.
- **Fresh chat.** A fresh chat with only the needed parts often works better.

**More detail**

- **Fixed container.** Claude Academy describes the context window as a container of fixed size. The AI can attend only to what is inside it, and anything outside is invisible.
- **A cliff.** The page says this limit is hard-edged. The model works normally until the input is too big, then it fails, and cutting is often silent, so you may get no warning.
- **No learning from fixes.** The model does not learn from your corrections. It responds only to what is in the conversation right now.
- **Buried middle.** A key instruction hidden in the middle of a long input may be missed. The course says to put important material first.
- **Ways to cope.** Break long work into chunks and give critical context again when needed. Memory features, projects and larger windows also push the limit back.
- **Fresh start.** A new conversation starts from zero. The course exercise shows this by correcting the AI in one chat and then asking in a new chat.

**Deep dive**

- **Method.** For a long report, ask about one section at a time. Paste only that section and the rules for it.
- **Worked example (made up).** Arun has a 40 page report (made up) and 20 questions. He splits it into 4 parts and asks 5 questions on each. He starts a new chat for each part with a short summary of the goal.
- **Common mistake.** Staying in one huge chat and blaming the AI when it misses details.
- **Ask yourself.** Is my most important instruction at the top, where it is easy to see?
- **Red flags.** Answers that ignore a rule you gave earlier, or repeat an old mistake you already corrected.
- **Variation: long email thread.** Copy only the last three messages and your question. Leave out greetings and signatures.
- **Mini-exercise.** Put one rule in the middle of a long text and ask a question that needs it. Then move it to the top and compare.
- **Checklist.** Only needed parts pasted, key rule first, one job per chat, and key context given again in a new chat.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Start a fresh chat with only the needed parts; B. Type the question in capitals; C. Ask the same thing many times; D. Wait a few hours. Correct: A. Why: Less clutter leaves the important text easier to use.

Answers in a very long chat start missing details. What helps most?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only.

**Weak:** `Here is everything. Summarise the important bits.`

**Strong:** `From the section below on travel costs only, list each cost with its amount. If an amount is missing, write "missing".`

**Your turn:** Hide one odd detail in the middle of a long sample text. Ask about it. Then ask again in a fresh chat with only that section. Paste both answers.

**Hint if stuck:** Make the odd detail easy to check, such as a room number.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- The detail was checked in both chats
- Only needed text was used the second time
- A short handover note was written

**Check questions**

Teacher note: 1. What fills the window? -> Your text, files and replies.
Teacher note: 2. What do you move to a new chat? -> A short summary and the needed parts.
Teacher note: 3. How do you know a detail was missed? -> Compare with the source.

**Keep in your work kit:** a handover note template: goal, facts, decisions, next step.
