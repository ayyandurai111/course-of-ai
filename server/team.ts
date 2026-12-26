// Team seats: the buyer of a plan adds and removes the other accounts it covers.
import { db } from "./db.ts";
import { getEnv } from "./env.ts";
import { isExpired } from "./dates.ts";
import { planIdOf } from "./plans.ts";

export class TeamError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Seat swapping is limited: this many removals in this many days, per subscription.
export const MAX_CHANGES = 2;
const WINDOW_DAYS = 30;
export const windowStart = (now = Date.now()) =>
  new Date(now - WINDOW_DAYS * 86_400_000).toISOString();

// Plain ASCII only: no spaces, control characters or look-alike letters.
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

function input(body: Record<string, unknown>) {
  const planId = planIdOf(body.plan);
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!planId) throw new TeamError(400, "Invalid plan.");
  if (email.length > 254 || !EMAIL.test(email))
    throw new TeamError(400, "Type a valid email address.");
  return { planId, email };
}

export async function addMember(
  owner: { id: string; email?: string },
  body: Record<string, unknown>,
) {
  const { planId, email } = input(body);
  if (email === owner.email?.toLowerCase())
    throw new TeamError(400, "You already have a seat on this plan.");
  const { data: sub, error } = await db
    .from("subscriptions")
    .select("status, expires_at")
    .eq("user_id", owner.id)
    .eq("plan_id", planId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!sub || sub.status !== "active" || isExpired(sub.expires_at))
    throw new TeamError(403, "You need an active subscription to add people.");
  // Count and insert in ONE statement, so two requests at once cannot go past the seat limit.
  await getEnv()
    .DB.prepare(
      `INSERT OR IGNORE INTO plan_members (owner_id, plan_id, email)
       SELECT ?1, ?2, ?3
       WHERE (SELECT COUNT(*) FROM plan_members WHERE owner_id = ?1 AND plan_id = ?2)
             < (SELECT seats - 1 FROM plans WHERE id = ?2)`,
    )
    .bind(owner.id, planId, email)
    .run();
  const { data: saved, error: e2 } = await db
    .from("plan_members")
    .select("email")
    .eq("owner_id", owner.id)
    .eq("plan_id", planId)
    .eq("email", email)
    .maybeSingle();
  if (e2) throw new Error(e2.message);
  if (!saved) throw new TeamError(409, "All seats on this plan are used.");
  return { ok: true };
}

// What a removed team member leaves behind in group study. Every statement runs only while the email is no longer in
// plan_members, so it is safe in the same batch as the removal.
function removedPersonCleanup(ownerId: string, planId: string, email: string) {
  const d1 = getEnv().DB;
  const off =
    "NOT EXISTS (SELECT 1 FROM plan_members WHERE owner_id = ?1 AND plan_id = ?2 AND email = ?3)";
  const person = "(SELECT id FROM users WHERE lower(email) = ?3)";
  const theirs = `SELECT id FROM meetings WHERE owner_id = ?1 AND plan_id = ?2 AND creator_id = ${person}`;
  const bind = (sql: string) => d1.prepare(sql).bind(ownerId, planId, email);
  return [
    ...["study_signals", "study_peers", "study_sessions"].map((table) =>
      bind(
        `DELETE FROM ${table} WHERE ${off} AND plan_id IN (SELECT 'm-' || id FROM (${theirs}))`,
      ),
    ),
    bind(
      `DELETE FROM meeting_members WHERE ${off} AND meeting_id IN (${theirs})`,
    ),
    bind(`DELETE FROM meetings WHERE ${off} AND id IN (${theirs})`),
    bind(
      `DELETE FROM meeting_members WHERE ${off} AND user_id = ${person}
         AND meeting_id IN (SELECT id FROM meetings WHERE owner_id = ?1 AND plan_id = ?2)`,
    ),
  ];
}

export async function removeMember(
  owner: { id: string },
  body: Record<string, unknown>,
) {
  const { planId, email } = input(body);
  const d1 = getEnv().DB;
  // Every removal counts. Making some free would tell the buyer who has an account, and could be tricked.
  // One transaction: note the change if there is room, then remove only if it was noted.
  await d1.batch([
    d1
      .prepare(
        `INSERT INTO plan_member_removals (owner_id, plan_id)
         SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM plan_members
             WHERE owner_id = ?1 AND plan_id = ?2 AND email = ?3)
           AND (SELECT COUNT(*) FROM plan_member_removals
             WHERE owner_id = ?1 AND plan_id = ?2 AND removed_at > ?4) < ${MAX_CHANGES}`,
      )
      .bind(owner.id, planId, email, windowStart()),
    d1
      .prepare(
        `DELETE FROM plan_members
         WHERE owner_id = ?1 AND plan_id = ?2 AND email = ?3 AND changes() = 1`,
      )
      .bind(owner.id, planId, email),
  ]);
  const { data: left, error } = await db
    .from("plan_members")
    .select("email")
    .eq("owner_id", owner.id)
    .eq("plan_id", planId)
    .eq("email", email)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (left)
    throw new TeamError(
      429,
      `You can remove ${MAX_CHANGES} members in ${WINDOW_DAYS} days. Please try again later.`,
    );
  // The person is really off the team now (a refused removal threw above and changes nothing). Their meetings and
  // seats go too. This is a separate step on purpose: it must never get in the way of the removal itself (for
  // example on a database that has not had the group-study migrations yet). Access is re-checked on every call
  // anyway, so a failure here only leaves rows that the meeting sweep or the next removal tidies up.
  await getEnv()
    .DB.batch(removedPersonCleanup(owner.id, planId, email))
    .catch((e: unknown) => console.error("meeting cleanup failed", e));
  return { ok: true };
}
