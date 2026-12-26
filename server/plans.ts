// Subscription plans. ONE place decides what a plan is, what it costs and which courses it opens, and everything uses it:
// the public pricing page, the course page, the checkout, the access check (website and AI app) and the admin panel.
//
// A plan = a name, a list of features, a price, a period (1, 3, 6 or 12 months) and the courses it covers.
// A learner who subscribes gets EVERY course the plan covers, for the whole period. The list of courses is read
// each time access is checked, so adding a course to a plan opens it for the people already subscribed.
import { db, type Row } from "./db.ts";
import { isExpired } from "./dates.ts";

export const PLAN_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const planIdOf = (value: unknown) =>
  typeof value === "string" && PLAN_ID.test(value) ? value : "";

export type PublicPlan = {
  id: string;
  name: string;
  features: string[];
  priceCents: number;
  currency: string; // upper case, like "INR"
  durationMonths: number;
  seats: number; // accounts covered, the buyer included
  courses: { id: string; title: string }[];
};

const asFeatures = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

// The plans on sale (published), each with the courses it covers. Only PUBLISHED courses are listed to visitors.
// A failed read throws: callers that only display can catch it and show "no plans yet".
export async function listPublishedPlans(): Promise<PublicPlan[]> {
  const [plans, links, courses] = await Promise.all([
    db
      .from("plans")
      .select(
        "id, name, features, price_cents, currency, duration_months, seats, sort",
      )
      .eq("published", true)
      .order("sort")
      .order("created_at"),
    db.from("plan_courses").select("plan_id, course_id"),
    db
      .from("courses")
      .select("id, title, sort")
      .eq("published", true)
      .order("sort"),
  ]);
  for (const r of [plans, links, courses])
    if (r.error) throw new Error(r.error.message);
  const title = new Map<string, { title: string; at: number }>(
    (courses.data ?? []).map((c: Row, i: number) => [
      c.id as string,
      { title: c.title as string, at: i },
    ]),
  );
  const byPlan = new Map<string, string[]>();
  for (const l of links.data ?? []) {
    if (!title.has(l.course_id)) continue;
    const list = byPlan.get(l.plan_id) ?? [];
    list.push(l.course_id);
    byPlan.set(l.plan_id, list);
  }
  return (plans.data ?? []).map((p: Row) => ({
    id: p.id as string,
    name: p.name as string,
    features: asFeatures(p.features),
    priceCents: p.price_cents as number,
    currency: String(p.currency).toUpperCase(),
    durationMonths: p.duration_months as number,
    seats: p.seats as number,
    courses: (byPlan.get(p.id) ?? [])
      .sort((a, b) => title.get(a)!.at - title.get(b)!.at)
      .map((id) => ({ id, title: title.get(id)!.title })),
  }));
}

// ---- Who has which course through a plan -------------------------------------------------------------------
export type SubscriptionRow = {
  user_id: string;
  plan_id: string;
  status: "active" | "revoked";
  source: string;
  created_at: string;
  expires_at: string;
};

const MAX_SHARED = 30;

// Who is let in, when there are more members than seats (an admin lowered the number): the earliest added.
const seated = (members: Row[], seats: number) =>
  [...members]
    .sort((a, b) =>
      `${a.created_at} ${a.email}`.localeCompare(`${b.created_at} ${b.email}`),
    )
    .slice(0, Math.max(0, seats - 1));

// The subscriptions of OTHER people that cover this learner, because the buyer added their email.
async function sharedSubscriptions(userId: string): Promise<Row[]> {
  const { data: me, error } = await db
    .from("users")
    .select("email, email_verified")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!me?.email || !me.email_verified) return [];
  const email = String(me.email).toLowerCase();
  // A FIXED number of queries: anyone can add an address to their team, so the cost must not grow with that.
  const { data: mine, error: e1 } = await db
    .from("plan_members")
    .select("owner_id, plan_id, created_at")
    .eq("email", email)
    .order("created_at")
    .limit(MAX_SHARED);
  if (e1) throw new Error(e1.message);
  if (!mine?.length) return [];
  const owners = [...new Set(mine.map((m) => m.owner_id))];
  const planIds = [...new Set(mine.map((m) => m.plan_id))];
  const results = await Promise.all([
    db
      .from("subscriptions")
      .select("user_id, plan_id, status, expires_at")
      .in("user_id", owners),
    db.from("plans").select("id, seats").in("id", planIds),
    db
      .from("plan_members")
      .select("owner_id, plan_id, email, created_at")
      .in("owner_id", owners),
    db.from("users").select("id, email").in("id", owners),
  ]);
  for (const r of results) if (r.error) throw new Error(r.error.message);
  const [{ data: subs }, { data: plans }, { data: all }, { data: users }] =
    results;
  return mine.flatMap((m) => {
    const same = (x: Row) => x.plan_id === m.plan_id;
    const s = subs?.find((x) => x.user_id === m.owner_id && same(x));
    const plan = plans?.find((p) => p.id === m.plan_id);
    if (!s || !plan) return [];
    const team = (all ?? []).filter(
      (x) => x.owner_id === m.owner_id && same(x),
    );
    if (!seated(team, plan.seats).some((x) => x.email === email)) return [];
    return [
      {
        plan_id: s.plan_id,
        status: s.status,
        expires_at: s.expires_at,
        created_at: m.created_at,
        shared_by: users?.find((u) => u.id === m.owner_id)?.email ?? "",
        owner_id: m.owner_id,
      },
    ];
  });
}

// The same, for the admin panel: one subscription-shaped row for every seated member who has signed in.
export function memberRows(
  subscriptions: Row[],
  members: Row[],
  users: Row[],
  seatsOf: Map<string, number>,
): Row[] {
  const idOf = new Map(
    users
      .filter((u) => u.email_verified)
      .map((u) => [String(u.email).toLowerCase(), u.id as string]),
  );
  return subscriptions.flatMap((s) =>
    seated(
      members.filter(
        (m) => m.owner_id === s.user_id && m.plan_id === s.plan_id,
      ),
      seatsOf.get(s.plan_id) ?? 1,
    )
      .filter((m) => idOf.has(m.email))
      .map((m) => ({
        ...s,
        user_id: idOf.get(m.email),
        created_at: m.created_at,
      })),
  );
}

// Of these course ids, the ones that are PUBLISHED. A plan may list a course that is still a draft (so it is ready the
// day it goes live), but a plan must never open it: an unpublished course is hidden from everyone except admins.
export async function publishedCourseIds(ids: string[]): Promise<Set<string>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Set();
  const { data, error } = await db
    .from("courses")
    .select("id")
    .in("id", unique)
    .eq("published", true);
  // A failed read must not quietly open or close courses: fail the request instead.
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r: Row) => r.id as string));
}

// The courses a learner may open through plans: every PUBLISHED course of every subscription that is active and not over.
// Returns each course with the latest end date that covers it, the day the earliest covering plan started, and the plans that give it.
export async function planAccessFor(userId: string, now = Date.now()) {
  const { data: subs, error } = await db
    .from("subscriptions")
    .select("plan_id, status, created_at, expires_at")
    .eq("user_id", userId);
  // A failed read must never look like "this learner has no subscription": that would lock out a paying learner.
  if (error) throw new Error(error.message);
  const all = [
    ...(subs ?? []),
    ...(await sharedSubscriptions(userId)),
  ] as Row[];
  const live = all.filter(
    (s: Row) =>
      s.status === "active" && !isExpired(s.expires_at as string, now),
  );
  const out = new Map<
    string,
    { expiresAt: string; since: string; plans: string[] }
  >();
  if (live.length === 0) return { courses: out, subscriptions: all };
  const { data: links, error: e2 } = await db
    .from("plan_courses")
    .select("plan_id, course_id")
    .in(
      "plan_id",
      live.map((s: Row) => s.plan_id),
    );
  if (e2) throw new Error(e2.message);
  const published = await publishedCourseIds(
    (links ?? []).map((l: Row) => l.course_id as string),
  );
  const ends = new Map<string, string>();
  const starts = new Map<string, string>();
  for (const x of live) {
    const end = ends.get(x.plan_id);
    if (!end || x.expires_at > end) ends.set(x.plan_id, x.expires_at);
    const start = starts.get(x.plan_id);
    if (!start || x.created_at < start) starts.set(x.plan_id, x.created_at);
  }
  for (const l of links ?? []) {
    if (!published.has(l.course_id)) continue; // draft course: the plan does not open it yet
    const end = ends.get(l.plan_id)!;
    const start = starts.get(l.plan_id)!;
    const cur = out.get(l.course_id);
    if (!cur)
      out.set(l.course_id, {
        expiresAt: end,
        since: start,
        plans: [l.plan_id],
      });
    else {
      if (end > cur.expiresAt) cur.expiresAt = end;
      if (start < cur.since) cur.since = start;
      cur.plans.push(l.plan_id);
    }
  }
  return { courses: out, subscriptions: all };
}

// ---- One list of "who has what" for the admin panel ---------------------------------------------------------
// The admin screens were built around `enrollments` rows (one per learner and course). Subscriptions give the
// same thing: one row per learner and course the plan covers. This merges both into ONE row per learner and
// course, in the shape of an enrollments row, so every admin number counts a plan the same as a direct enrollment.
// Which row wins when a learner has the same course twice: one that is open now (no end date first, then the
// latest end), then one that ended, then a revoked one.
const rank = (r: Row, now: number) =>
  r.status !== "active"
    ? 0
    : isExpired(r.expires_at, now)
      ? 1
      : r.expires_at
        ? 2
        : 3;

export function mergeAccessRows(
  enrollments: Row[],
  subscriptions: Row[],
  planCourses: Row[],
  planNames: Map<string, string>,
  now = Date.now(),
): Row[] {
  const coursesOf = new Map<string, string[]>();
  for (const l of planCourses) {
    const list = coursesOf.get(l.plan_id) ?? [];
    list.push(l.course_id);
    coursesOf.set(l.plan_id, list);
  }
  const best = new Map<string, Row>();
  const offer = (row: Row) => {
    const key = `${row.user_id}:${row.course_id}`;
    const cur = best.get(key);
    if (!cur) return void best.set(key, row);
    const a = rank(row, now);
    const b = rank(cur, now);
    if (a > b || (a === b && (row.expires_at ?? "9") > (cur.expires_at ?? "9")))
      best.set(key, row);
  };
  for (const e of enrollments) offer(e);
  for (const s of subscriptions)
    for (const course of coursesOf.get(s.plan_id) ?? [])
      offer({
        user_id: s.user_id,
        course_id: course,
        status: s.status,
        source: "plan",
        plan_id: s.plan_id,
        plan_name: planNames.get(s.plan_id) ?? s.plan_id,
        created_at: s.created_at,
        expires_at: s.expires_at,
      });
  return [...best.values()];
}
