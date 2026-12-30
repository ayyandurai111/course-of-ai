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

// ---- The rules ---------------------------------------------------------------
// Every function: (state, totalSteps, now[, the thing being checked][, config]) -> { ok: true } | { ok: false, message }.
// `now` is a time in milliseconds (Date.now()). With config.off every rule says ok.

// ---- Question-led lessons (server/fiveStage.ts) --------------------------------
// One stage at a time. `since` is when the furthest stage was first served. The Code stage (3) needs the learner to
// run something, so it waits the run time; the others wait half the reading time.
export function canAdvanceStage(
  stage: number,
  since: string | null,
  now: number,
  reply: unknown,
  cfg: GateConfig = DEFAULT_CONFIG,
): GateResult {
  if (cfg.off) return OK;
  const waited = secondsSince(since, now);
  const need =
    stage === 3 ? cfg.minRunSeconds : Math.floor(cfg.minExplainSeconds / 2);
  if (waited === null || waited < need)
    return no(
      `Too early: the learner has not had time to do this stage. Ask the stage's one question, WAIT for their real reply, then call next_stage with their words.${TELL}`,
    );
  if (wordCount(reply) < 1)
    return no(
      `The learner's reply is missing. Ask the stage's one question, WAIT, and pass their own words to next_stage.${TELL}`,
    );
  return OK;
}
