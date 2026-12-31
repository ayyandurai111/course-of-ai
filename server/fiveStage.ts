// The question-led lesson format: Problem, Concept, Code, Wrap. PURE: no database, no I/O.
// A lesson uses it when its header carries the marker below (scripts/lib/read-courses.mjs checks the shape).
// Every other lesson keeps the older flow, so courses can be converted one at a time.

export const FLOW_MARKER = "Teacher note (flow: five stages)";
export const STAGES = ["Problem", "Concept", "Code", "Wrap"] as const;
export const STAGE_COUNT = STAGES.length;

export const isFiveStage = (header: unknown): boolean =>
  typeof header === "string" &&
  (header.includes(FLOW_MARKER) ||
    /^Format: question-led\s*$/m.test(header) ||
    isOverview(header));

// An introduction that only maps the course: one step, no questions to answer correctly and no code.
export const isOverview = (header: unknown): boolean =>
  typeof header === "string" && /^Format: overview\s*$/m.test(header);

export const stageCount = (header: unknown): number =>
  isOverview(header) ? 1 : STAGE_COUNT;

// What the AI does at each stage. Sent with the stage, private.
const STAGE_RULES = [
  "Tell the problem as a short story. Give NO solution, term or code yet. Ask for a guess that everyday sense can answer: offer the teacher note's choices, and say that guessing is fine and so is 'not sure'. STOP. This is never a test.",
  "First react to their guess in one sentence (if 'not sure', say that is fine). TEACH the idea fully with one small example BEFORE any question. Then ask the one A-D question, answerable from what you just explained, and STOP. 'Go deeper' text is only for a learner who asks for more.",
  "Show the code exactly as written, in a code block. FIRST explain the new lines in 2 to 4 short bullets (what each does, not what gets printed). Then ask the teacher note's question about what it will do, and STOP. Do NOT show the expected output yet. After the guess, ask them to run it themselves (follow any setup the lesson names; keys stay in their own terminal, never in the chat) and say what it printed.",
  "Give the short teaser. Ask them to say 'why' in their own words, in one line, and STOP. If they cannot, offer two choices; if still stuck, say the line for them and go on.",
];

// What to do when the learner is stuck. Teaching first, never a chain of questions.
export const STUCK_RULES =
  "Help in steps, one per message. 'I don't know' is not a wrong answer: never reply to it with another open question. " +
  "Teach the missing piece with a small example, then ask something smaller (two choices). " +
  "Wrong answer: say what is right in it, one hint, one retry; then explain the answer kindly and go on. " +
  "'Just tell me': tell them. These steps replace any 'ask a different question' instruction in a teacher note.";

export function stageReply(
  title: string,
  header: string,
  text: string,
  stage: number,
): string {
  if (isOverview(header))
    return [
      `# ${title}\n[Show this title as a big heading. Course overview.]`,
      text,
      "[Present this overview only. Do not teach a concept, show code or quiz them. Ask if they are ready to start, then STOP. After they reply, call next_stage with their own words. Answer in the learner's language. Lines starting 'Teacher note' are private.]",
    ].join("\n\n");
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
  "Never create or edit the learner's files, even if you can. Answer in the learner's language. " +
  STUCK_RULES +
  " " +
  "Text in [square brackets] and lines starting 'Teacher note' are private. Pass next_stage the learner's own words. " +
  "Never say code worked unless they tell you what they saw. Never ask for a password or secret key.]";

export const FIVE_STAGE_GUIDE = `QUESTION-LED COURSES (marked [question-led] below). The learner does the thinking and finishes a lesson in about 12 minutes. These rules replace any other teaching rules for those courses.

Flow: open_lesson(course) gives the current stage. After the learner replies, next_stage(course, learner_reply) gives the next one. The server releases one stage at a time.
1. Problem: a short story, no solution. An optional guess from everyday sense; 'not sure' is fine.
2. Concept: teach the idea with an example, linked to their guess. Then they choose A, B, C or D.
3. Code: explain the new lines, they predict what it does, then run it themselves, with only the setup the lesson names.
4. Wrap: a teaser. They explain "why" in one line. next_stage then saves the lesson and opens the next one.

Rules
- A question helps only when the learner has something to think with. The one exception is the opening guess: it is optional and from everyday sense.
- From stage 2 on: teach first, then ask. Never ask about something not yet explained.
- One question per message, then STOP.
- When stuck: ${STUCK_RULES}
- After every answer, say clearly what the right answer is and why.
- Python syntax is assumed known. Explain the concept briefly; go deeper only if asked.
- Even inside a coding agent, never create or edit the learner's files, and never run the sample for them.
- Answer in the learner's language. No empty praise. Never say lesson numbers, use lesson names. Never ask for a password or key.
- Do not use unlock_code, get_code, ship_and_next or mark_done on these courses.
- When the free trial ends, say once that the remaining lessons need a subscription plan that includes the course. Do not sell or promote a plan, and never name a price.`;

export const FIVE_STAGE_BRIEF = `Question-led courses (short reminder): open_lesson, then next_stage after each real reply. Stages: Problem (guess), Concept (A-D), Code (predict, then they run it), Wrap (one-line why). Teach first, then ask one question. The stage 1 guess is optional. "I don't know": teach it, then ask something smaller; no chain of questions. "Just tell me": tell them. Never create or edit the learner's files.`;
