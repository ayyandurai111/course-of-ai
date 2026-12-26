// Visual lessons for the website: the animated companion of a lesson (migration 0011).
//
// The same course is taught by an AI through the MCP server and on the website. The website part is only a way to SEE a
// lesson; it never finishes a lesson and never opens or closes a gate (those live in `progress` and `lesson_state` and
// belong to the MCP). The website keeps its own position in `visual_state`. Four actions, reached through POST /api/account like every other website action:
//
//   visual_list    { course }                 the lessons of a course, which have a visual, and which are open
//   visual_open    { course, lesson }         the visual of one lesson (only if it is open for this learner)
//   visual_result  { course, lesson, score }  save the learner's quiz result (shown on the dashboard)
//   visual_position { course, lesson, step, reached }  save where the learner is, to continue there next time
//
// Who may open what is decided in access.ts, the same code the MCP uses.
import { db } from "./db.ts";
import { DEFAULT_CATEGORY } from "./categories.ts";
import type { AuthUser } from "./auth.ts";
import { type Access, lessonAccess, loadAccess } from "./access.ts";
import {
  visualResume,
  visualStates,
  type LessonState,
  type VisualRow,
} from "./order.ts";

// Visual lessons open in order, by the learner's VISUAL progress only (finishing the quiz opens the next one). The AI
// teacher's progress is separate and changes nothing here. Set it to false to open every visual the course gives them.
export const VISUAL_OPENS_IN_ORDER = true;

export class VisualError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;
const NOT_FOUND = "That course was not found.";

function courseOf(body: Record<string, unknown>): string {
  const course = body.course;
  if (typeof course !== "string" || !SLUG.test(course))
    throw new VisualError(404, NOT_FOUND);
  return course;
}

function lessonOf(body: Record<string, unknown>): number {
  const n = body.lesson;
  if (!Number.isInteger(n) || (n as number) < 1 || (n as number) > 10_000)
    throw new VisualError(404, "That lesson was not found.");
  return n as number;
}

// A course the learner has no access to answers like a course that does not exist.
async function accessOf(user: AuthUser, course: string): Promise<Access> {
  const access = await loadAccess(user);
  if (
    !access ||
    !(access.enrolled.includes(course) || access.trial.includes(course))
  )
    throw new VisualError(404, NOT_FOUND);
  return access;
}

async function stateMap(
  userId: string,
  course: string,
  withVisual: number[],
): Promise<Map<number, LessonState>> {
  const [done, seen] = await Promise.all(
    ["visual_progress", "visual_state"].map(async (table) => {
      const { data, error } = await db
        .from(table)
        .select("lesson")
        .eq("user_id", userId)
        .eq("course_id", course);
      // A failed read must not look like "nothing done": that would lock a learner out of their lessons.
      if (error) throw new VisualError(500, "Could not load your progress.");
      return new Set<number>(
        (data ?? []).map((r: { lesson: number }) => r.lesson),
      );
    }),
  );
  return visualStates(withVisual, done!, seen!);
}

// Why a lesson cannot be opened now, or null when it can.
const closedReason = (
  access: Access,
  course: string,
  lesson: number,
  state: LessonState | undefined,
): "paid" | "locked" | null => {
  if (lessonAccess(access, course, lesson) !== "open") return "paid";
  if (VISUAL_OPENS_IN_ORDER && state === "locked") return "locked";
  return null;
};

export async function visualList(
  user: AuthUser,
  body: Record<string, unknown>,
) {
  const course = courseOf(body);
  const access = await accessOf(user, course);
  const [{ data: lessons, error }, { data: results }, { data: places }] =
    await Promise.all([
      db
        .from("lessons")
        .select("number, title, has_visual")
        .eq("course_id", course)
        .order("number"),
      db
        .from("visual_progress")
        .select("lesson, score, total")
        .eq("user_id", user.id)
        .eq("course_id", course),
      db
        .from("visual_state")
        .select("lesson, step, total_steps, updated_at")
        .eq("user_id", user.id)
        .eq("course_id", course),
    ]);
  if (error) throw new VisualError(500, "Could not load the lessons.");
  const rows = lessons ?? [];
  const states = await stateMap(
    user.id,
    course,
    rows
      .filter((l: { has_visual: boolean }) => l.has_visual)
      .map((l: { number: number }) => l.number),
  );
  const best = new Map<number, { score: number; total: number }>(
    (results ?? []).map(
      (r: { lesson: number; score: number; total: number }) => [
        r.lesson,
        { score: r.score, total: r.total },
      ],
    ),
  );
  const open = rows
    .filter(
      (l: { number: number; has_visual: boolean }) =>
        l.has_visual &&
        closedReason(access, course, l.number, states.get(l.number)) === null,
    )
    .map((l: { number: number }) => l.number);
  return {
    course,
    // Where to continue (null when the learner has not opened a visual of this course yet).
    last: visualResume(
      (places ?? []) as VisualRow[],
      open,
      new Set(best.keys()),
    ),
    lessons: rows.map(
      (l: { number: number; title: string; has_visual: boolean }) => {
        const reason = closedReason(
          access,
          course,
          l.number,
          states.get(l.number),
        );
        return {
          number: l.number,
          title: l.title,
          hasVisual: l.has_visual,
          state: states.get(l.number) ?? "locked",
          open: reason === null,
          reason,
          result: best.get(l.number) ?? null,
        };
      },
    ),
  };
}

export async function visualOpen(
  user: AuthUser,
  body: Record<string, unknown>,
) {
  const course = courseOf(body);
  const lesson = lessonOf(body);
  const access = await accessOf(user, course);

  const { data: all } = await db
    .from("lessons")
    .select("number, has_visual")
    .eq("course_id", course);
  const numbers = (all ?? []).map((l: { number: number }) => l.number);
  if (!numbers.includes(lesson))
    throw new VisualError(404, "That lesson was not found.");

  // The check comes BEFORE the visual text is read from the database, so a closed lesson never leaves the server.
  const states = await stateMap(
    user.id,
    course,
    (all ?? [])
      .filter((l: { has_visual: boolean }) => l.has_visual)
      .map((l: { number: number }) => l.number),
  );
  const reason = closedReason(access, course, lesson, states.get(lesson));
  if (reason === "paid")
    throw new VisualError(
      403,
      "This lesson is not part of the free trial. Subscribe to a plan that includes this course to open it.",
      { reason },
    );
  if (reason === "locked")
    throw new VisualError(
      403,
      "Finish the quiz of the lesson before this one first. Lessons open in order.",
      { reason },
    );

  const { data: row } = await db
    .from("lessons")
    .select("number, title, visual")
    .eq("course_id", course)
    .eq("number", lesson)
    .maybeSingle();
  if (!row?.visual)
    throw new VisualError(404, "This lesson has no visual yet.");

  const { data: result } = await db
    .from("visual_progress")
    .select("score, total")
    .eq("user_id", user.id)
    .eq("course_id", course)
    .eq("lesson", lesson)
    .maybeSingle();
  // The course category decides how the picture is drawn: Professional courses get the storyboard (see the website's
  // features/visual/Storyboard.tsx), the others keep the 3D diagram.
  const { data: meta } = await db
    .from("courses")
    .select("category")
    .eq("id", course)
    .maybeSingle();
  const place = await savedPlace(user.id, course, lesson);
  const total = stepsOf(row.visual);
  return {
    course,
    lesson,
    title: row.title,
    category: (meta?.category as string | undefined) ?? DEFAULT_CATEGORY,
    // Where the learner stopped in this lesson. Clamped: the lesson may have fewer steps than when it was saved.
    position: place
      ? {
          step: Math.min(place.step, total),
          reached: Math.min(place.max_step, total),
        }
      : null,
    state: states.get(lesson) ?? "locked",
    visual: row.visual,
    result: result ?? null,
  };
}

const stepsOf = (visual: unknown) => {
  const steps = (visual as { S?: unknown[] })?.S;
  return Array.isArray(steps) ? Math.max(1, steps.length) : 1;
};

async function savedPlace(userId: string, course: string, lesson: number) {
  const { data } = await db
    .from("visual_state")
    .select("step, max_step")
    .eq("user_id", userId)
    .eq("course_id", course)
    .eq("lesson", lesson)
    .maybeSingle();
  return data as { step: number; max_step: number } | null;
}

export async function visualPosition(
  user: AuthUser,
  body: Record<string, unknown>,
) {
  // The same checks as visual_open: a position can only be saved for a visual the learner may open.
  const opened = await visualOpen(user, body);
  const total = stepsOf(opened.visual);
  if (!Number.isInteger(body.step))
    throw new VisualError(400, "The step must be a whole number.");
  const clamp = (n: number) => Math.max(1, Math.min(total, n));
  const step = clamp(body.step as number);
  const reached = Number.isInteger(body.reached)
    ? clamp(body.reached as number)
    : step;
  const maxStep = Math.max(step, reached, opened.position?.reached ?? 1);
  const { error } = await db.from("visual_state").upsert(
    {
      user_id: user.id,
      course_id: opened.course,
      lesson: opened.lesson,
      step,
      max_step: maxStep,
      total_steps: total,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,course_id,lesson" },
  );
  if (error) throw new VisualError(500, "Could not save your place.");
  return { step, reached: maxStep };
}

export async function visualResult(
  user: AuthUser,
  body: Record<string, unknown>,
) {
  // The same checks as visual_open: a result can only be saved for a visual the learner may open.
  const opened = await visualOpen(user, body);
  // The number of questions comes from the stored visual, never from the browser.
  const total = Array.isArray((opened.visual as { Q?: unknown[] })?.Q)
    ? (opened.visual as { Q: unknown[] }).Q.length
    : 0;
  const raw = body.score;
  if (!Number.isInteger(raw))
    throw new VisualError(400, "The score must be a whole number.");
  const score = Math.max(0, Math.min(total, raw as number));

  const { data: old } = await db
    .from("visual_progress")
    .select("score, total")
    .eq("user_id", user.id)
    .eq("course_id", opened.course)
    .eq("lesson", opened.lesson)
    .maybeSingle();
  // The best result is kept. If the lesson got more or fewer questions since, the new quiz starts a new record.
  const keep = old && old.total === total ? Math.max(old.score, score) : score;
  const { error } = await db.from("visual_progress").upsert(
    {
      user_id: user.id,
      course_id: opened.course,
      lesson: opened.lesson,
      score: keep,
      total,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,course_id,lesson" },
  );
  if (error) throw new VisualError(500, "Could not save the result.");
  return { score: keep, total };
}

// Called from handleAccount after the login, the size limit and the rate limit.
export async function handleVisualAction(
  user: AuthUser,
  body: Record<string, unknown>,
) {
  switch (body.action) {
    case "visual_list":
      return visualList(user, body);
    case "visual_open":
      return visualOpen(user, body);
    case "visual_result":
      return visualResult(user, body);
    case "visual_position":
      return visualPosition(user, body);
    default:
      throw new VisualError(400, "Unknown action.");
  }
}
