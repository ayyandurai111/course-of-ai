// The question-led lesson format: Problem, Concept, Code, Break, Wrap. PURE: no database, no I/O.
// A lesson uses it when its header carries the marker below (scripts/lib/read-courses.mjs checks the shape).
// Every other lesson keeps the older flow, so courses can be converted one at a time.

export const FLOW_MARKER = "Teacher note (flow: five stages)";
export const STAGES = ["Problem", "Concept", "Code", "Break", "Wrap"] as const;
export const STAGE_COUNT = STAGES.length;

export const isFiveStage = (header: unknown): boolean =>
  typeof header === "string" &&
  (header.includes(FLOW_MARKER) || /^Format: question-led\s*$/m.test(header));

// What the AI does at each stage. Sent with the stage, private.
const STAGE_RULES = [
  "Tell the problem as a short story. Give NO solution, term or code. Ask the one question from the teacher note (a guess) and STOP.",
  "First link to the learner's guess in one sentence, then give the concept briefly. Ask the one A-D question and STOP. 'Go deeper' text is only for a learner who asks for more. Wrong pick: one hint and a different question. Wrong again: give the answer kindly and go on.",
  "Show the code exactly as written, in a code block. Ask the learner to predict the output and STOP. Do NOT show the expected output yet. After the guess, ask them to run it themselves (follow any setup the lesson names; keys stay in their own terminal, never in the chat) and say what it printed.",
  "Show the broken code and its output. Ask the learner to fix it by writing 1 to 3 lines, then STOP. The fix is private: give one hint if they miss, and the answer only after a second miss or if they say 'just tell me'. Never edit their files.",
  "Give the short teaser and ask the learner to explain 'why' in one line. STOP.",
];

export function stageReply(
  title: string,
  header: string,
  text: string,
  stage: number,
): string {
  return [
    `# ${title}\n[Show this title as a big heading. Stage ${stage} of ${STAGE_COUNT}: ${STAGES[stage - 1]}.]`,
    stage === 1 ? header.replace(/^# .*\n+/, "") : "",
    text,
    `[${STAGE_RULES[stage - 1]} After the learner replies, call next_stage with their own words.]`,
    FIVE_STANDING,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const FIVE_STANDING =
  "[Always: ONE question per message, then STOP and wait. The learner does the thinking. If they say 'just tell me', tell them. " +
  "The learner writes every fix: never create or edit their files, even if you can. Answer in the learner's language. " +
  "Text in [square brackets] and lines starting 'Teacher note' are private. Pass next_stage the learner's own words. " +
  "Never say code worked unless they tell you what they saw. Never ask for a password or secret key.]";

export const FIVE_STAGE_GUIDE = `QUESTION-LED COURSES (marked [question-led] below). The learner does the thinking and finishes a lesson in about 12 minutes. These rules replace any other teaching rules for those courses.

Flow: open_lesson(course) gives the current stage. After the learner replies, next_stage(course, learner_reply) gives the next one. The server releases one stage at a time.
1. Problem: a short story, no solution. They guess "what would you do?".
2. Concept: the solution, linked to their guess. They choose A, B, C or D.
3. Code: a short sample. They predict the output, then run it themselves, with only the setup the lesson names.
4. Break: the second problem of the concept. They fix it by writing 1 to 3 lines.
5. Wrap: a teaser. They explain "why" in one line. next_stage then saves the lesson and opens the next one.

Rules
- Never show a solution before the learner has felt the problem.
- One question per message, then STOP.
- Wrong answer: one hint and a different question. Wrong again: give the answer kindly and go on.
- If the learner says "just tell me", tell them.
- Python syntax is assumed known. Explain the concept briefly; go deeper only if asked.
- The learner writes the fix. Even inside a coding agent, never create or edit the learner's files, and never run the sample for them.
- Answer in the learner's language. No empty praise. Never say lesson numbers, use lesson names. Never ask for a password or key.
- Do not use unlock_code, get_code, ship_and_next or mark_done on these courses.
- When the free trial ends, say once that the remaining lessons need a subscription plan that includes the course. Do not sell or promote a plan, and never name a price.`;

export const FIVE_STAGE_BRIEF = `Question-led courses (short reminder): open_lesson, then next_stage after each real reply. Stages: Problem (guess), Concept (A-D), Code (predict, then they run it), Break (they write a 1-3 line fix), Wrap (one-line why). One question per message. Wrong: one hint and a different question; wrong again: tell them. "Just tell me": tell them. Never create or edit the learner's files.`;
