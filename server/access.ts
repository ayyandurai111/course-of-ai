// Who may open which lesson. ONE place, used by the MCP server (the AI teacher) and by the website (the visual lessons),
// so the two ways of taking the same course can never disagree about what a learner has paid for.
//
// The rules:
//   - A learner who has a course (through a subscription plan that covers it, an admin grant, an older purchase, or
//     because they are an admin) may open every lesson of it.
//   - Every other published course is a free trial: only the first FREE_TRIAL_LAST_LESSON lessons are open.
//   - A course the learner has no access to answers exactly like a course that does not exist.
import { db } from "./db.ts";
import { isExpired } from "./dates.ts";
import { type AuthUser, isAdminUser } from "./auth.ts";
import { getEnv } from "./env.ts";
import { isFreeLesson } from "./order.ts";
import { planAccessFor } from "./plans.ts";

/** `enrolled` = courses the learner has (by plan, grant or earlier purchase). `trial` = published courses they may only sample. */
export type Access = { enrolled: string[]; trial: string[] };

export async function loadAccess(user: AuthUser): Promise<Access | null> {
  // Testing: an admin has every course open, free, published or not. No enrollment row is needed or written.
  if (isAdminUser(user, getEnv().ADMIN_EMAILS)) {
    const { data: all } = await db.from("courses").select("id");
    const ids = (all ?? []).map((r: { id: string }) => r.id);
    return ids.length ? { enrolled: ids, trial: [] } : null;
  }

  const { data: rows } = await db
    .from("enrollments")
    .select("course_id, expires_at")
    .eq("user_id", user.id)
    .eq("status", "active");
  // A course whose access period has ended is closed for the AI app and the website alike (checked on every request).
  const now = Date.now();
  const direct = (rows ?? [])
    .filter((r: { expires_at: string | null }) => !isExpired(r.expires_at, now))
    .map((r: { course_id: string }) => r.course_id);
  // Plus every course of every subscription that is active and not over (the same rule, checked on every request).
  const viaPlans = await planAccessFor(user.id, now);
  const enrolled = [...new Set([...direct, ...viaPlans.courses.keys()])];

  // Free trial: every published course the learner does not own yet, for its first lessons only.
  const { data: pub, error } = await db
    .from("courses")
    .select("id")
    .eq("published", true);
  if (error) throw new Error(error.message);
  const trial = (pub ?? [])
    .map((r: { id: string }) => r.id)
    .filter((id: string) => !enrolled.includes(id));
  if (enrolled.length === 0 && trial.length === 0) return null;

  return { enrolled, trial };
}

export type LessonAccess =
  | "open" // the learner may open this lesson
  | "paid_only" // the course is only a free trial for this learner, and this lesson is not free
  | "no_course"; // no access to the course (or no such course)

export function lessonAccess(
  access: Access,
  course: string,
  lesson: number,
): LessonAccess {
  if (access.enrolled.includes(course)) return "open";
  if (access.trial.includes(course))
    return isFreeLesson(lesson) ? "open" : "paid_only";
  return "no_course";
}
