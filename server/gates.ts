// The lesson locks. PURE: no database, no clock of its own, no I/O, so every rule can be unit-tested.
//
// Why this exists: a rule written in a prompt is only a request. A fast model once fetched three steps five
// seconds apart, wrote ten files, saved the progress and only then explained anything, so the learner ran
// nothing. These rules are checked by the SERVER on every tool call, so they hold for every AI app and model.
//
// The order of EVERY lesson (the learner's current, unfinished lesson only):
//   1. open_lesson step 1          the explanation only: no code, no question       (STOP 1: the learner reads and replies)
//   2. ask_question                the learner's reply opens the ONE question        (STOP 2: the learner answers)
//      -> check_answer / unlock_code  (phase understood)
//   3. open_lesson step 2, get_code, the AI writes the files       (phase coded)
//   4. the AI gives the run commands and STOPS; the learner runs them     -> check_run         (phase verified)
//   5. later steps (3 and up), then mark_done
//
// What the locks guarantee: the ORDER, a minimum amount of real time for the human, and a stored record of
// the learner's own words. What they cannot do: see the human. An AI that invents the learner's words can
// still pass. See docs/MCP_TOOLS.md ("Limits").

export const MIN_EXPLAIN_SECONDS = 20;
export const MIN_RUN_SECONDS = 30;
export const MIN_ANSWER_CHARS = 5;
// The learner's reply to the explanation ("ok, I understood" is enough; an empty or one-letter reply is not).
export const MIN_ASK_CHARS = 2;
// "ok" or "done" is not a report: the learner has to say what they saw ("it worked" is enough).
export const MIN_REPORT_CHARS = 6;
// How much of the learner's words is stored.
export const MAX_ANSWER_STORED = 300;
export const MAX_REPORT_STORED = 500;

export type Phase = "explain" | "understood" | "coded" | "verified";
const RANK: Record<Phase, number> = {
  explain: 0,
  understood: 1,
  coded: 2,
  verified: 3,
};
const isPhase = (x: unknown): x is Phase =>
  typeof x === "string" && Object.hasOwn(RANK, x);

// What is stored in lesson_state for the gates.
export type GateState = {
  phase: Phase;
  phase_at: string | null;
  max_step: number;
  asked_at: string | null; // when the understanding question was handed out; null = only the explanation so far
  check_answer: string | null;
  run_report: string | null;
};

export type GateConfig = {
  off: boolean;
  minExplainSeconds: number;
  minRunSeconds: number;
};
export const DEFAULT_CONFIG: GateConfig = {
  off: false,
  minExplainSeconds: MIN_EXPLAIN_SECONDS,
  minRunSeconds: MIN_RUN_SECONDS,
};

export type GateResult = { ok: true } | { ok: false; message: string };
const OK: GateResult = { ok: true };
const no = (message: string): GateResult => ({ ok: false, message });

// Settings from the environment. "off" is the only way to switch the locks off. A bad number means the default.
export function gateConfig(env: {
  GATES?: string;
  GATE_MIN_EXPLAIN_SECONDS?: string;
  GATE_MIN_RUN_SECONDS?: string;
}): GateConfig {
  const seconds = (v: string | undefined, fallback: number) => {
    if (v === undefined || v.trim() === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    off: (env.GATES ?? "").trim().toLowerCase() === "off",
    minExplainSeconds: seconds(
      env.GATE_MIN_EXPLAIN_SECONDS,
      MIN_EXPLAIN_SECONDS,
    ),
    minRunSeconds: seconds(env.GATE_MIN_RUN_SECONDS, MIN_RUN_SECONDS),
  };
}

// A stored row (or no row at all, or an old row written before the migration) as a complete state.
export function toState(
  row: Record<string, unknown> | null | undefined,
): GateState {
  const max = Number(row?.max_step);
  return {
    phase: isPhase(row?.phase) ? row.phase : "explain",
    phase_at: typeof row?.phase_at === "string" ? row.phase_at : null,
    max_step: Number.isInteger(max) && max >= 1 ? max : 1,
    asked_at: typeof row?.asked_at === "string" ? row.asked_at : null,
    check_answer:
      typeof row?.check_answer === "string" ? row.check_answer : null,
    run_report: typeof row?.run_report === "string" ? row.run_report : null,
  };
}

export const atLeast = (phase: Phase, min: Phase) => RANK[phase] >= RANK[min];

// The learner's own words as stored and as measured: control and invisible characters are removed (line breaks and tabs
// become spaces), runs of white space become one space, then it is trimmed. `max` shortens by whole characters.
export function cleanWords(text: unknown, max: number): string {
  if (typeof text !== "string") return "";
  const clean = text
    .replace(/[\t\n\r]/g, " ") // line breaks and tabs are just spaces
    .replace(/[\p{Cc}\p{Cf}]/gu, "") // other control and invisible characters are removed
    .replace(/\s+/g, " ")
    .trim();
  return [...clean].slice(0, max).join("");
}
// Length before shortening: a 10 000 character answer is still an answer.
const wordCount = (text: unknown) =>
  cleanWords(text, Number.MAX_SAFE_INTEGER).length;

// Every refusal ends with this, so the AI tells the learner in a kind, number-free way.
const TELL =
  " Tell the learner kindly, in their own language, what is happening, and refer to lessons by name, never by number.";

const secondsSince = (iso: string | null, now: number) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : Math.max(0, (now - t) / 1000);
};

// The furthest step the phase allows. Used to bring an old or interrupted "resume" step back to a step that is open.
export function furthestStep(state: GateState, totalSteps: number): number {
  const reach =
    state.phase === "verified" ? totalSteps : state.phase === "explain" ? 1 : 2;
  return Math.max(1, Math.min(reach, totalSteps));
}

// What the AI must do next. Shown in every open_lesson reply and in every refusal's "what to do".
export function nextAction(state: GateState, totalSteps: number): string {
  switch (state.phase) {
    case "explain":
      return state.asked_at
        ? "ask the ONE understanding question as a multiple-choice question with 4 or 5 lettered options, then STOP and wait for the learner's pick; " +
            "then call unlock_code with their own words (check_answer also works)"
        : "teach step 1 (explain all of its content completely and in detail, with no set length, NO code, NO question yet), then STOP and wait for the learner's reply; " +
            "then call ask_question with their own words to get the ONE understanding question";
    case "understood":
      return state.max_step < 2
        ? "call open_lesson with step 2, then get_code, then write the files yourself"
        : "call get_code and write the files yourself (once), then give the exact run commands";
    case "coded":
      return "give the exact run commands, then STOP and wait for the learner to say what they saw; then call ship_and_next with their own words (check_run also works)";
    default:
      return state.max_step < totalSteps
        ? `continue with open_lesson step ${state.max_step + 1}`
        : "finish the tests the steps ask for, then call mark_done";
  }
}

// The line appended to open_lesson replies.
export const statusLine = (state: GateState, totalSteps: number) =>
  `[Gate: phase=${state.phase}, next required action=${nextAction(state, totalSteps)}. PRIVATE: never show this line to the learner.]`;

// Why the learner is not yet past `needed`, in plain English for the AI.
function because(state: GateState, needed: Phase): string {
  if (atLeast(state.phase, needed)) return "";
  if (state.phase === "explain")
    return state.asked_at
      ? "the learner has not answered the understanding question yet. Ask the question, WAIT for their reply, " +
          "then call check_answer (or unlock_code) with their words."
      : "the learner has not read step 1 and replied yet. Explain step 1, WAIT for their reply, call ask_question with their words, " +
          "ask the question you get, WAIT for the answer, then call check_answer (or unlock_code) with their words.";
  if (needed === "verified" && state.phase === "understood")
    return (
      "the code has not been written and run yet. Call open_lesson with step 2, then get_code, write the files yourself, " +
      "give the exact run commands, WAIT for the learner to say what they saw, then call check_run with their words."
    );
  return (
    "the learner has not run the code and told you what they saw yet. Give the exact run commands, WAIT for their report, " +
    "then call check_run with their words."
  );
}

// ---- The rules ---------------------------------------------------------------
// Every function: (state, totalSteps, now[, the thing being checked][, config]) -> { ok: true } | { ok: false, message }.
// `now` is a time in milliseconds (Date.now()). With config.off every rule says ok.

export function canServeStep(
  state: GateState,
  totalSteps: number,
  _now: number,
  step: number,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off || step <= 1) return OK; // step 1 and any step going back: always open
  if (step === 2) {
    if (atLeast(state.phase, "understood")) return OK;
    return no(`Step 2 is locked: ${because(state, "understood")}${TELL}`);
  }
  if (atLeast(state.phase, "verified")) return OK;
  return no(`Step ${step} is locked: ${because(state, "verified")}${TELL}`);
}

export function canGetCode(
  state: GateState,
  totalSteps: number,
  _now: number,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off) return OK;
  if (!atLeast(state.phase, "understood"))
    return no(`The code is locked: ${because(state, "understood")}${TELL}`);
  if (state.max_step < 2)
    return no(
      `The code is locked: step 2 has not been taught yet. Call open_lesson with step 2, teach it, and then ask for the code.${TELL}`,
    );
  return OK;
}

// STOP 1 -> 2: the learner read the explanation and replied; now the server hands out the question.
export function canAskQuestion(
  state: GateState,
  totalSteps: number,
  now: number,
  reply: unknown,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off) return OK;
  if (state.phase !== "explain")
    return no(
      `The understanding question was already answered for this lesson (phase=${state.phase}). Do not call ask_question again. Next: ${nextAction(state, totalSteps)}.${TELL}`,
    );
  const since = secondsSince(state.phase_at, now);
  if (since === null)
    return no(
      `Step 1 has not been taught yet. Call open_lesson with step 1, explain it completely and in detail, in plain words, and WAIT for the learner's reply.${TELL}`,
    );
  if (since < cfg.minExplainSeconds)
    return no(
      `Too early: the learner has not had time to read the explanation. Explain step 1 and WAIT for the learner's real reply. ` +
        `If they have already replied, give them a moment and call ask_question again with their own words.${TELL}`,
    );
  if (wordCount(reply) < MIN_ASK_CHARS)
    return no(
      `The learner's reply is missing. Explain step 1, WAIT, and pass the learner's own reply (even a few words) to ask_question. Do not write it for them.${TELL}`,
    );
  return OK;
}

export function canConfirmUnderstood(
  state: GateState,
  totalSteps: number,
  now: number,
  answer: unknown,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off) return OK;
  if (state.phase !== "explain")
    return no(
      `The understanding question was already answered for this lesson (phase=${state.phase}). Do not call check_answer again. Next: ${nextAction(state, totalSteps)}.${TELL}`,
    );
  if (!state.asked_at)
    return no(
      `The understanding question has not been asked yet. Explain step 1, WAIT for the learner's reply, call ask_question with their words, ` +
        `ask the question it gives, WAIT for the answer, then call check_answer (or unlock_code) with their words.${TELL}`,
    );
  const since = secondsSince(state.phase_at, now);
  if (since === null)
    return no(
      `The question has not been handed out yet, so there is nothing to confirm. Call ask_question, ask the question and WAIT.${TELL}`,
    );
  // The clock of the answer starts when the question is handed out: half the reading time is enough to type an answer.
  if (since < Math.floor(cfg.minExplainSeconds / 2))
    return no(
      `Too early: the learner has not had time to think. Ask the understanding question and WAIT for the learner's real reply. ` +
        `If they have already answered, give them a moment and call check_answer again with their own words.${TELL}`,
    );
  if (wordCount(answer) < MIN_ANSWER_CHARS)
    return no(
      `The learner's answer is missing or too short. Ask the understanding question, WAIT, and pass the learner's own words (at least a few words) to check_answer. Do not write the answer for them.${TELL}`,
    );
  return OK;
}

export function canConfirmRun(
  state: GateState,
  totalSteps: number,
  now: number,
  report: unknown,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off) return OK;
  if (state.phase !== "coded") {
    return no(
      state.phase === "verified"
        ? `The run was already confirmed for this lesson. Do not call check_run again. Next: ${nextAction(state, totalSteps)}.${TELL}`
        : `Nothing to confirm yet: the code has not been written for the learner. Next: ${nextAction(state, totalSteps)}.${TELL}`,
    );
  }
  const since = secondsSince(state.phase_at, now);
  // No clock at all counts as "too early" (fail closed), the same as the understanding question does.
  if (since === null || since < cfg.minRunSeconds)
    return no(
      `Too early: the learner has not had time to run the code. Give the exact run commands, WAIT until the learner comes back and says what they saw, then call check_run with their own words.${TELL}`,
    );
  if (wordCount(report) < MIN_REPORT_CHARS)
    return no(
      `The learner's report is missing. Ask what they saw when they ran it (an error, or the result; never ask for passwords or keys) and pass their own words to check_run.${TELL}`,
    );
  return OK;
}

export function canSaveProgress(
  state: GateState,
  totalSteps: number,
  _now: number,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off) return OK;
  if (state.phase !== "verified")
    return no(
      `The lesson is not finished: ${because(state, "verified")}${TELL}`,
    );
  if (state.max_step < totalSteps)
    return no(
      `The lesson is not finished: not every step has been taught. Next: call open_lesson with step ${state.max_step + 1} and teach it. Then finish the tests the steps ask for and call mark_done.${TELL}`,
    );
  return OK;
}
