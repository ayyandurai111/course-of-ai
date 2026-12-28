# Lesson 10: Internal Controls and Audit Support

Goal: Write controls and audit lists in a shape a reviewer can sign, with gaps marked To confirm.
Module: Close and controls

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://openai.com/academy/finance/ and https://openai.com/academy/responsible-and-safe-use/

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

The auditors send a list of six requests. Suresh knows the vendor payment control exists, but nobody wrote it down: who approves, how often, and where the evidence is.

- **Narrative.** Ask the AI to document a control in plain language. OpenAI's prompt asks for the objective, frequency, owner, evidence, review steps and common failure modes. Give it your process notes and nothing else, so it describes your control and not a typical one.
- **Tracker.** For an audit, ask for a tracker of the requests. OpenAI's prompt asks for suggested columns, status values, owner assignment rules and a weekly cadence to keep requests moving. Each request then has one owner and one status.
- **Memo.** For a judgment area, ask for a memo outline. OpenAI's prompt uses these sections: facts, guidance, analysis, conclusion, key judgments and documentation to retain. The AI gives the structure. OpenAI says it is not a licensed professional, so the conclusion is for a qualified person.
- **Sign-off.** Evidence and approval stay with named people. Anthropic says not to rely on Claude for Excel for audit-critical calculations without verification, and its finance guide has the controller and reviewer sign off. OpenAI's team keeps read, edit and sharing permissions separate, with a named reviewer approving official changes.

**More detail**

- **Use case name.** OpenAI lists accounting and audit support as a use case. It covers memo drafting, policy summaries, control narratives and PBC coordination.
- **Outputs it names.** For this use case, OpenAI lists memo outlines, policy summaries, control descriptions and audit question-and-answer prep.
- **Not a licensed professional.** OpenAI says ChatGPT is not a licensed professional. Do not rely on it alone for legal or financial decisions.
- **Bias.** OpenAI says outputs may contain bias. Review them carefully and judge the conclusions yourself.
- **Verify and review.** OpenAI says to double-check critical facts against trusted sources and to have a person review important work.
- **Keep logs.** If your employer expects disclosure of AI use, keep conversation links or logs. This helps if an auditor asks how a draft was made.
- **Company policy first.** OpenAI says to check your organization's AI policies before you use ChatGPT for work.

**Deep dive**

- **Method.** For each control, collect your process notes, then ask for a narrative. Compare each sentence with the notes. Delete any sentence the notes do not support.
- **Worked example (made up).** Suresh's notes say the Finance Manager approves payments over 50,000 each Friday and saves the approval email. The draft adds 'a second approver for large amounts'. His notes say nothing about this, so he removes it.
- **Common mistake.** Letting the AI describe a typical control. An auditor tests your control, not a typical one.
- **Ask yourself.** Can I show evidence for each sentence in the narrative?
- **Red flags.** Stop if the draft names an approver who does not exist. Stop if a frequency differs from your calendar.
- **One owner, one status.** In the tracker, no request may have two owners. A request with two owners is often done by neither.
- **Variation: policy summary.** For a policy summary, ask for the rules in short lines and mark any rule you cannot find in the policy text.
- **Mini-exercise.** Write four lines of notes about one control. Ask for a narrative. Mark each sentence as supported or added.
- **Checklist.** Notes only, objective stated, frequency stated, owner named, evidence location named, failure modes listed, reviewer signed.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. The AI; B. A named human reviewer; C. Nobody, it goes straight to the auditor; D. The bank. Correct: B. Why: Finance keeps the decision and the sign-off.

Who signs off an AI-drafted control description?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. The sample notes deliberately omit the frequency of the monthly bank check and where evidence is stored. A good draft writes To confirm for both. It also needs an owner for each of the six requests, one status value each, and a weekly cadence.

**Weak:** `Write controls.`

**Strong:** `Help me document the vendor payment approval control in plain language. Use only the process notes below. Include objective, frequency, owner, evidence, review steps and common failure modes. Where the notes do not say, write "To confirm". Then build a tracker for the six audit requests below with columns, status values, owner rules and a weekly cadence.`

**Your turn:** Run the strong prompt with the sample notes in a new chat without this course connected. Then write an evidence checklist for that control: what a reviewer must see, and who signs. Paste the control description, the tracker and your checklist.

**Hint if stuck:** If the notes do not say who approves, the draft must say To confirm.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- Gaps in the notes are marked To confirm
- Every request has an owner and a status
- The checklist names who signs

**Check questions**

Teacher note: 1. Name three parts of a control description. -> For example objective, frequency, owner, evidence, review steps, failure modes.
Teacher note: 2. What does the AI write when the notes are silent? -> To confirm.
Teacher note: 3. Who decides an accounting conclusion? -> A qualified person.

**Keep in your work kit:** your control evidence checklist.
