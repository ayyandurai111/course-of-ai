// Lessons are numbered from 1 in every course. Lesson 1 is the introduction.
export const FIRST_LESSON = 1;

// Free trial: lessons FIRST_LESSON up to this number of every published course are open to any signed-in
// learner, with no payment and no enrollment. Everything after it needs the course to be bought.
// Change it here only.
export const FREE_TRIAL_LAST_LESSON = 2;
// How many lessons the trial holds (used in the text the AI and the website show).
export const FREE_TRIAL_LESSONS = FREE_TRIAL_LAST_LESSON - FIRST_LESSON + 1;
export const isFreeLesson = (lesson: number) =>
  lesson >= FIRST_LESSON && lesson <= FREE_TRIAL_LAST_LESSON;

// Lessons are taken in order. A lesson is open when every lesson before it is done.
//   done    - the learner finished it (always open, so they can review)
//   current - the first lesson not done yet: the one to study now
//   locked  - comes after the current lesson, so it cannot be opened yet
export type LessonState = "done" | "current" | "locked";

export function lessonStates(
  numbers: number[],
  done: Set<number>,
): Map<number, LessonState> {
  const states = new Map<number, LessonState>();
  let currentFound = false;
  for (const n of [...numbers].sort((a, b) => a - b)) {
    if (done.has(n)) states.set(n, "done");
    else if (!currentFound) {
      states.set(n, "current");
      currentFound = true;
    } else states.set(n, "locked");
  }
  return states;
}

export const percentDone = (done: number, total: number) =>
  total === 0 ? 0 : Math.round((done / total) * 100);

// ---- "New" and "Updated" tags -------------------------------------------------
// A lesson is flagged for a learner when it changed AFTER they enrolled and they have not finished
// it since that change. "new" = added after they enrolled and never finished. Otherwise "updated".
export type LessonFlag = "new" | "updated" | null;

export function lessonFlag(
  lesson: { created_at?: string | null; content_updated_at?: string | null },
  enrolledAt: string | null | undefined,
  doneAt: string | null | undefined,
): LessonFlag {
  const enrolled = Date.parse(enrolledAt ?? "");
  const changed = Date.parse(lesson.content_updated_at ?? "");
  const created = Date.parse(lesson.created_at ?? "");
  if (Number.isNaN(enrolled) || Number.isNaN(changed)) return null;
  if (changed <= enrolled) return null; // changed before they joined
  if (doneAt && Date.parse(doneAt) >= changed) return null; // finished after the last change
  return !doneAt && created > enrolled ? "new" : "updated";
}

// The course tag: "updated" while any lesson still carries a tag.
export const courseFlag = (flags: LessonFlag[]): "updated" | null =>
  flags.some(Boolean) ? "updated" : null;

// ---- Where the learner stopped (resume) --------------------------------------
export type StateRow = {
  lesson: number;
  last_step: number;
  total_steps: number;
  updated_at?: string;
  /** Lesson lock phase (migration 0009). Absent in rows read without it. */
  phase?: string;
};

// The resume point is the saved step of the lesson that is "current" (the first one not done).
// Saved steps of finished lessons are ignored, and so is step 1 with nothing done yet (nothing to resume).
// Step 1 with a later lock phase (the learner already answered the question) is a resume point too.
export function resumePoint(
  rows: StateRow[],
  states: Map<number, LessonState>,
) {
  const row = rows.find(
    (r) =>
      states.get(r.lesson) === "current" &&
      (r.last_step > 1 || (r.phase && r.phase !== "explain")),
  );
  return row
    ? {
        lesson: row.lesson,
        step: row.last_step,
        total: row.total_steps,
        phase: row.phase,
      }
    : null;
}

// ---- Admin -------------------------------------------------------------------
// ADMIN_EMAILS is a comma-separated list of emails, set as a Cloudflare Pages secret.
export function isAdminEmail(
  email: string | undefined,
  list: string | undefined,
): boolean {
  if (!email || !list) return false;
  return list
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

// ---- Where the learner stopped in the VISUAL lessons (website) ----------------
// Separate from the AI teacher's resume point above: its own table (visual_state), its own position.
export type VisualRow = {
  lesson: number;
  step: number;
  total_steps: number;
  updated_at: string;
};

// The lesson to open when the learner comes back to a course: the one seen last. When that one is finished
// (last step seen and quiz done), the next lesson that is open. `open` = lessons with a visual the learner may open.
export function visualResume(
  rows: VisualRow[],
  open: number[],
  quizDone: Set<number>,
): { lesson: number; step: number; total: number } | null {
  const sorted = [...open].sort((a, b) => a - b);
  const last = rows
    .filter((r) => sorted.includes(r.lesson))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
  if (!last) return null;
  if (last.step >= last.total_steps && quizDone.has(last.lesson)) {
    const next = sorted.find((n) => n > last.lesson);
    if (next !== undefined) {
      const row = rows.find((r) => r.lesson === next);
      return {
        lesson: next,
        step: row?.step ?? 1,
        total: row?.total_steps ?? 0, // 0 = not opened yet
      };
    }
  }
  return { lesson: last.lesson, step: last.step, total: last.total_steps };
}

// The visual lessons have their own order, from their own progress: the AI teacher's progress plays no part.
// A visual is done when its quiz is finished; the first one not done is open, the ones after it wait.
// Lessons without a visual are not in the list, so they never block. A lesson the learner has already opened
// (`seen`) stays open, so nothing closes behind them.
export function visualStates(
  withVisual: number[],
  done: Set<number>,
  seen: Set<number>,
): Map<number, LessonState> {
  const states = lessonStates(withVisual, done);
  for (const [n, state] of states)
    if (state === "locked" && seen.has(n)) states.set(n, "current");
  return states;
}
