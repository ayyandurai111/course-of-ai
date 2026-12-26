// Admin panel logic. Every function here is called by the account function ONLY after it has checked
// that the caller is an admin (email in ADMIN_EMAILS and a confirmed email address).
//
// How it works: the data is small enough to load whole (about 10,000 learners, see docs/ADMIN.md),
// so each action reads what it needs, works the numbers out in code, and sends back only the page of
// results the screen needs. Nothing here ever returns lesson text, steps or answers.
import { db } from "./db.ts";
import { lessonStates, percentDone, resumePoint } from "./order.ts";
import {
  dayBuckets,
  DAY_MS,
  GRANT_MONTHS,
  expiryFor,
  isExpired,
  isPlanDuration,
} from "./dates.ts";
import { toCsv } from "./csv.ts";
import { PLAN_ID, memberRows, mergeAccessRows } from "./plans.ts";

export const MAX_USERS = 10_000; // how many accounts the admin panel reads
export const PAGE_SIZE = 25; // learners per page
// Rows per database request. D1 has no small row cap, and the free plan allows only 50 queries per
// request, so every table is read in as few big requests as possible.
const DB_PAGE = 10_000;
const INACTIVE_DAYS = 14;
const LIST_LIMIT = 20; // length of the "needs attention" lists
const EVENT_LIMIT = 50; // length of the activity lists

// An error with a status the caller can send back. The message is plain English and safe to show.
export class AdminError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ---- input checks ------------------------------------------------------------------------------
const COURSE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function courseSlug(value: unknown, what = "course"): string {
  if (typeof value !== "string" || !COURSE_ID.test(value))
    throw new AdminError(400, `Invalid ${what}.`);
  return value;
}
export function userUuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value))
    throw new AdminError(400, "Invalid learner id.");
  return value.toLowerCase();
}
function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
  what: string,
): T {
  if (value === undefined || value === null || value === "") return fallback;
  if (
    typeof value !== "string" ||
    !(allowed as readonly string[]).includes(value)
  )
    throw new AdminError(400, `Invalid ${what}.`);
  return value as T;
}

export type LearnerQuery = {
  search: string;
  course: string;
  status: "" | "active" | "revoked";
  progress: "" | "not_started" | "in_progress" | "finished";
  sort: "joined" | "active" | "progress";
  dir: "asc" | "desc";
  page: number;
};

export function parseLearnerQuery(body: Record<string, unknown>): LearnerQuery {
  const search =
    body.search === undefined || body.search === null ? "" : body.search;
  if (typeof search !== "string" || search.length > 100)
    throw new AdminError(400, "Invalid search.");
  const course =
    body.course === undefined || body.course === null || body.course === ""
      ? ""
      : courseSlug(body.course);
  let page = 1;
  if (body.page !== undefined && body.page !== null) {
    if (
      typeof body.page !== "number" ||
      !Number.isInteger(body.page) ||
      body.page < 1 ||
      body.page > 10_000
    )
      throw new AdminError(400, "Invalid page.");
    page = body.page;
  }
  return {
    search: search.trim().toLowerCase(),
    course,
    status: oneOf(
      body.status,
      ["active", "revoked"] as const,
      "" as const,
      "status",
    ) as LearnerQuery["status"],
    progress: oneOf(
      body.progress,
      ["not_started", "in_progress", "finished"] as const,
      "" as const,
      "progress filter",
    ) as LearnerQuery["progress"],
    sort: oneOf(
      body.sort,
      ["joined", "active", "progress"] as const,
      "joined",
      "sort",
    ),
    dir: oneOf(body.dir, ["asc", "desc"] as const, "desc", "sort direction"),
    page,
  };
}

// ---- reading the data ----------------------------------------------------------------------------
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// Reads a whole table, DB_PAGE rows at a time.
async function fetchAll(
  table: string,
  columns: string,
  order: string[],
): Promise<Row[]> {
  const head = await db
    .from(table)
    .select(columns, { count: "exact", head: true });
  if (head.error) throw head.error;
  const total = head.count ?? 0;
  const ranges: number[] = [];
  for (let from = 0; from < total; from += DB_PAGE) ranges.push(from);
  const rows: Row[] = [];
  // A few requests at a time, in order, so the rows come back in a stable order.
  for (let i = 0; i < ranges.length; i += 6) {
    const batch = await Promise.all(
      ranges.slice(i, i + 6).map(async (from) => {
        let q = db.from(table).select(columns);
        for (const col of order) q = q.order(col, { ascending: true });
        const { data, error } = await q.range(from, from + DB_PAGE - 1);
        if (error) throw error;
        return data ?? [];
      }),
    );
    for (const part of batch) rows.push(...part);
  }
  return rows;
}

type AuthUser = {
  id: string;
  email: string;
  createdAt: string | null;
  lastSignIn: string | null;
};

// The learners are the rows of our own `users` table (a copy of the sign-in account, kept up to date by
// auth.ts each time someone signs in). Sign-in itself is Better Auth (betterAuth.ts); the users table is its user table.
const toUser = (u: Row): AuthUser => ({
  id: u.id,
  email: u.email ?? "(no email)",
  createdAt: u.created_at ?? null,
  lastSignIn: u.last_sign_in_at ?? null,
});

async function loadUsers(): Promise<{
  users: Map<string, AuthUser>;
  truncated: boolean;
}> {
  const { data, error } = await db
    .from("users")
    .select("id, email, created_at, last_sign_in_at")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(MAX_USERS + 1);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  // One more than the limit means there are more accounts than the panel reads.
  const truncated = rows.length > MAX_USERS;
  return {
    users: new Map(rows.slice(0, MAX_USERS).map((r: Row) => [r.id, toUser(r)])),
    truncated,
  };
}

type CourseInfo = {
  id: string;
  title: string;
  published: boolean;
  numbers: number[];
  titles: Map<number, string>;
};

async function loadCourses(): Promise<Map<string, CourseInfo>> {
  const [{ data: courses, error: e1 }, { data: lessons, error: e2 }] =
    await Promise.all([
      db.from("courses").select("id, title, published").order("sort"),
      db.from("lessons").select("course_id, number, title").order("number"),
    ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const map = new Map<string, CourseInfo>();
  for (const c of courses ?? [])
    map.set(c.id, {
      id: c.id,
      title: c.title,
      published: c.published,
      numbers: [],
      titles: new Map(),
    });
  for (const l of lessons ?? []) {
    const c = map.get(l.course_id);
    if (!c) continue;
    c.numbers.push(l.number);
    c.titles.set(l.number, l.title);
  }
  for (const c of map.values()) c.numbers.sort((a, b) => a - b);
  return map;
}

// ---- one enrollment, worked out ----------------------------------------------------------------
export type Resume = { lesson: number; step: number; total: number } | null;
export type EnrollmentRow = {
  userId: string;
  courseId: string;
  courseTitle: string;
  status: "active" | "revoked";
  source: string; // free, razorpay, manual (a direct enrollment) or plan (a subscription plan covers the course)
  planName: string | null; // for source "plan": which plan
  enrolledAt: string | null;
  // When access ends (null = no end date) and whether that moment has passed. An expired enrollment is still
  // "active" in the database, but the learner cannot use the course, so the admin numbers do not count it.
  expiresAt: string | null;
  expired: boolean;
  doneCount: number;
  total: number;
  percent: number;
  completed: boolean;
  resume: Resume;
  goal: string | null;
  lastActive: string | null;
};
type Worked = {
  row: EnrollmentRow;
  states: Map<number, "done" | "current" | "locked">;
  started: Set<number>;
};

function work(
  course: CourseInfo,
  e: Row,
  done: Row[],
  saved: Row[],
  goal: string | null,
): Worked {
  const states = lessonStates(
    course.numbers,
    new Set(done.map((r) => r.lesson)),
  );
  const doneCount = [...states.values()].filter((v) => v === "done").length;
  const times = [
    ...done.map((r) => r.done_at),
    ...saved.map((r) => r.updated_at),
  ].filter(Boolean) as string[];
  return {
    states,
    started: new Set(saved.map((r) => r.lesson)),
    row: {
      userId: e.user_id,
      courseId: course.id,
      courseTitle: course.title,
      status: e.status,
      source: e.source,
      planName: e.plan_name ?? null,
      enrolledAt: e.created_at ?? null,
      expiresAt: e.expires_at ?? null,
      expired: e.status === "active" && isExpired(e.expires_at),
      doneCount,
      total: course.numbers.length,
      percent: percentDone(doneCount, course.numbers.length),
      completed:
        course.numbers.length > 0 && doneCount === course.numbers.length,
      resume: resumePoint(saved as never, states),
      goal,
      lastActive: times.length ? times.sort().at(-1)! : null,
    },
  };
}

// Groups rows by "user:course" so each enrollment finds its own progress quickly.
function groupByPair(rows: Row[]): Map<string, Row[]> {
  const map = new Map<string, Row[]>();
  for (const r of rows) {
    const key = `${r.user_id}:${r.course_id}`;
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }
  return map;
}

// Every (learner, course) the learner has or had, from direct enrollments AND subscription plans, one row each.
async function loadAccessRows(userId?: string): Promise<Row[]> {
  const cols = "user_id, course_id, status, source, created_at, expires_at";
  const subCols = "user_id, plan_id, status, source, created_at, expires_at";
  const [enrollments, subs, links, plans] = await Promise.all([
    userId
      ? db.from("enrollments").select(cols).eq("user_id", userId)
      : Promise.resolve({
          data: await fetchAll("enrollments", cols, ["user_id", "course_id"]),
          error: null,
        }),
    userId
      ? db.from("subscriptions").select(subCols).eq("user_id", userId)
      : Promise.resolve({
          data: await fetchAll("subscriptions", subCols, [
            "user_id",
            "plan_id",
          ]),
          error: null,
        }),
    db.from("plan_courses").select("plan_id, course_id"),
    db.from("plans").select("id, name, seats"),
  ]);
  for (const r of [enrollments, subs, links, plans]) if (r.error) throw r.error;

  // People covered by someone else's team plan count like any subscriber.
  const members = await fetchAll(
    "plan_members",
    "owner_id, plan_id, email, created_at",
    ["owner_id", "plan_id", "email"],
  );
  let shared: Row[] = [];
  if (members.length > 0) {
    const users = await fetchAll("users", "id, email, email_verified", ["id"]);
    const owned = userId
      ? await fetchAll("subscriptions", subCols, ["user_id", "plan_id"])
      : (subs.data ?? []);
    shared = memberRows(
      owned,
      members,
      users,
      new Map((plans.data ?? []).map((p: Row) => [p.id, p.seats])),
    ).filter((r) => !userId || r.user_id === userId);
  }

  return mergeAccessRows(
    enrollments.data ?? [],
    [...(subs.data ?? []), ...shared],
    links.data ?? [],
    new Map(
      (plans.data ?? []).map((p: Row) => [p.id as string, p.name as string]),
    ),
  );
}

type Snapshot = {
  courses: Map<string, CourseInfo>;
  users: Map<string, AuthUser>;
  truncated: boolean;
  worked: Worked[];
  enrollments: Row[];
};

async function snapshot(): Promise<Snapshot> {
  const [courses, { users, truncated }, enrollments, progress, states, goals] =
    await Promise.all([
      loadCourses(),
      loadUsers(),
      loadAccessRows(),
      fetchAll("progress", "user_id, course_id, lesson, done_at", [
        "user_id",
        "course_id",
        "lesson",
      ]),
      fetchAll(
        "lesson_state",
        "user_id, course_id, lesson, last_step, total_steps, updated_at",
        ["user_id", "course_id", "lesson"],
      ),
      fetchAll("learner_goals", "user_id, course_id, goal", [
        "user_id",
        "course_id",
      ]),
    ]);
  const doneBy = groupByPair(progress);
  const savedBy = groupByPair(states);
  const goalBy = new Map(
    goals.map((g) => [`${g.user_id}:${g.course_id}`, g.goal as string]),
  );
  const worked: Worked[] = [];
  for (const e of enrollments) {
    const course = courses.get(e.course_id);
    if (!course) continue;
    const key = `${e.user_id}:${e.course_id}`;
    worked.push(
      work(
        course,
        e,
        doneBy.get(key) ?? [],
        savedBy.get(key) ?? [],
        goalBy.get(key) ?? null,
      ),
    );
  }
  return { courses, users, truncated, worked, enrollments };
}

const emailOf = (users: Map<string, AuthUser>, id: string) =>
  users.get(id)?.email ?? "(unknown)";
const isRecent = (iso: string | null, since: number) =>
  Boolean(iso) && Date.parse(iso!) >= since;

// ---- 1. Overview + Courses tab -------------------------------------------------------------------
export async function adminOverview(now = Date.now()) {
  const snap = await snapshot();
  // Expired enrollments are over: they no longer count as active learners.
  const active = snap.worked.filter(
    (w) => w.row.status === "active" && !w.row.expired,
  );

  // Per course. The funnel and drop-off numbers follow the same rules as the old admin_stats.
  const courses = [...snap.courses.values()].map((c) => {
    const people = active.filter((w) => w.row.courseId === c.id);
    const perLesson = new Map(
      c.numbers.map((n) => [n, { done: 0, inProgress: 0 }]),
    );
    let completed = 0;
    let percentSum = 0;
    for (const w of people) {
      for (const [n, st] of w.states) {
        if (st === "done") perLesson.get(n)!.done++;
        // "In progress" = the learner is on this lesson now and has started it.
        if (st === "current" && w.started.has(n))
          perLesson.get(n)!.inProgress++;
      }
      if (w.row.completed) completed++;
      percentSum += w.row.percent;
    }
    let previousDone = people.length; // everyone who enrolled "reached" the first lesson
    const lessons = c.numbers.map((n) => {
      const s = perLesson.get(n)!;
      const dropOff =
        previousDone > 0
          ? Math.round(
              ((previousDone - s.done - s.inProgress) / previousDone) * 100,
            )
          : 0;
      previousDone = s.done;
      return {
        number: n,
        title: c.titles.get(n) ?? "",
        done: s.done,
        inProgress: s.inProgress,
        dropOff,
      };
    });
    return {
      id: c.id,
      title: c.title,
      published: c.published,
      enrolled: people.length,
      completed,
      avgPercent: people.length ? Math.round(percentSum / people.length) : 0,
      completionRate: people.length
        ? Math.round((completed / people.length) * 100)
        : 0,
      lessons,
    };
  });

  const day = (n: number) => now - n * DAY_MS;
  const createdAt = [...snap.users.values()].map((u) => u.createdAt);
  const activeUsers = new Set(
    active
      .filter((w) => isRecent(w.row.lastActive, day(7)))
      .map((w) => w.row.userId),
  );
  const percentSum = active.reduce((n, w) => n + w.row.percent, 0);

  const neverStarted = active
    .filter((w) => w.row.lastActive === null)
    .sort((a, b) =>
      (a.row.enrolledAt ?? "").localeCompare(b.row.enrolledAt ?? ""),
    );
  const inactive = active
    .filter(
      (w) =>
        w.row.lastActive !== null &&
        !w.row.completed &&
        Date.parse(w.row.lastActive) <= day(INACTIVE_DAYS),
    )
    .sort((a, b) => a.row.lastActive!.localeCompare(b.row.lastActive!));
  const item = (w: Worked) => ({
    userId: w.row.userId,
    email: emailOf(snap.users, w.row.userId),
    course: w.row.courseId,
    courseTitle: w.row.courseTitle,
    since: w.row.lastActive ?? w.row.enrolledAt,
    days: Math.floor(
      (now - Date.parse((w.row.lastActive ?? w.row.enrolledAt) as string)) /
        DAY_MS,
    ),
  });

  return {
    kpis: {
      learners: snap.users.size,
      new7: createdAt.filter((t) => isRecent(t, day(7))).length,
      new30: createdAt.filter((t) => isRecent(t, day(30))).length,
      active7: activeUsers.size,
      enrollments: active.length,
      completions: active.filter((w) => w.row.completed).length,
      avgProgress: active.length ? Math.round(percentSum / active.length) : 0,
    },
    signups: dayBuckets(createdAt, 30, now),
    enrollmentsDaily: dayBuckets(
      snap.enrollments.map((e) => e.created_at),
      30,
      now,
    ),
    neverStarted: {
      total: neverStarted.length,
      items: neverStarted.slice(0, LIST_LIMIT).map(item),
    },
    inactive: {
      total: inactive.length,
      items: inactive.slice(0, LIST_LIMIT).map(item),
    },
    courses,
    truncated: snap.truncated,
  };
}

// ---- 2. Learners tab -------------------------------------------------------------------------------
type Learner = { user: AuthUser; enrollments: EnrollmentRow[] };

function learnersOf(snap: Snapshot): Learner[] {
  const byUser = new Map<string, EnrollmentRow[]>();
  for (const w of snap.worked) {
    const list = byUser.get(w.row.userId);
    if (list) list.push(w.row);
    else byUser.set(w.row.userId, [w.row]);
  }
  return [...snap.users.values()].map((user) => ({
    user,
    enrollments: byUser.get(user.id) ?? [],
  }));
}

// The learners that pass the filters, with the numbers the list needs. `considered` is the set of
// enrollments the filters looked at: all of them, or only the chosen course's.
function selectLearners(snap: Snapshot, q: LearnerQuery) {
  const out: {
    learner: Learner;
    considered: EnrollmentRow[];
    percent: number;
    lastActive: string | null;
    status: string;
  }[] = [];
  for (const learner of learnersOf(snap)) {
    if (q.search && !learner.user.email.toLowerCase().includes(q.search))
      continue;
    const considered = q.course
      ? learner.enrollments.filter((e) => e.courseId === q.course)
      : learner.enrollments;
    if (q.course && considered.length === 0) continue;
    const act = considered.filter((e) => e.status === "active" && !e.expired);
    const anyActive = act.length > 0;
    const anyRevoked = considered.some((e) => e.status === "revoked");
    if (q.status === "active" && !anyActive) continue;
    if (q.status === "revoked" && !(anyRevoked && !anyActive)) continue;
    if (q.progress) {
      if (!anyActive) continue;
      const finished = act.every((e) => e.completed);
      const notStarted = act.every(
        (e) => e.percent === 0 && e.lastActive === null,
      );
      const bucket = finished
        ? "finished"
        : notStarted
          ? "not_started"
          : "in_progress";
      if (bucket !== q.progress) continue;
    }
    const times = act.map((e) => e.lastActive).filter(Boolean) as string[];
    out.push({
      learner,
      considered,
      percent: anyActive
        ? Math.round(act.reduce((n, e) => n + e.percent, 0) / act.length)
        : 0,
      lastActive: times.length ? times.sort().at(-1)! : null,
      status: anyActive ? "active" : anyRevoked ? "revoked" : "none",
    });
  }
  const sign = q.dir === "asc" ? 1 : -1;
  out.sort((a, b) => {
    let c = 0;
    if (q.sort === "joined")
      c =
        (a.learner.user.createdAt ?? "").localeCompare(
          b.learner.user.createdAt ?? "",
        ) * sign;
    else if (q.sort === "progress") c = (a.percent - b.percent) * sign;
    else {
      // Learners who were never active always go last, whichever way the list is sorted.
      if (a.lastActive === null || b.lastActive === null)
        c = a.lastActive === b.lastActive ? 0 : a.lastActive === null ? 1 : -1;
      else c = a.lastActive.localeCompare(b.lastActive) * sign;
    }
    return (
      c ||
      a.learner.user.email.localeCompare(b.learner.user.email) ||
      a.learner.user.id.localeCompare(b.learner.user.id)
    );
  });
  return out;
}

export async function adminLearners(body: Record<string, unknown>) {
  const q = parseLearnerQuery(body);
  const snap = await snapshot();
  const all = selectLearners(snap, q);
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Math.min(q.page, pages);
  return {
    total: all.length,
    page,
    pages,
    pageSize: PAGE_SIZE,
    learners: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((x) => ({
      id: x.learner.user.id,
      email: x.learner.user.email,
      joinedAt: x.learner.user.createdAt,
      lastActive: x.lastActive,
      percent: x.percent,
      status: x.status,
      courses: x.learner.enrollments.map((e) => ({
        id: e.courseId,
        title: e.courseTitle,
        status: e.status,
        percent: e.percent,
      })),
    })),
    truncated: snap.truncated,
  };
}

export async function adminLearner(body: Record<string, unknown>) {
  const id = userUuid(body.user);
  const { data: u, error } = await db
    .from("users")
    .select("id, email, created_at, last_sign_in_at")
    .eq("id", id)
    .maybeSingle();
  if (error || !u) throw new AdminError(404, "That learner was not found.");

  const [courses, enrollments, progress, states, goals] = await Promise.all([
    loadCourses(),
    loadAccessRows(id).then((data) => ({ data, error: null })),
    db
      .from("progress")
      .select("user_id, course_id, lesson, done_at")
      .eq("user_id", id),
    db
      .from("lesson_state")
      .select("user_id, course_id, lesson, last_step, total_steps, updated_at")
      .eq("user_id", id),
    db
      .from("learner_goals")
      .select("user_id, course_id, goal")
      .eq("user_id", id),
  ]);
  for (const r of [enrollments, progress, states, goals])
    if (r.error) throw r.error;
  const doneBy = groupByPair(progress.data ?? []);
  const savedBy = groupByPair(states.data ?? []);
  const goalBy = new Map(
    (goals.data ?? []).map((g) => [
      `${g.user_id}:${g.course_id}`,
      g.goal as string,
    ]),
  );

  const rows: EnrollmentRow[] = [];
  for (const e of enrollments.data ?? []) {
    const course = courses.get(e.course_id);
    if (!course) continue;
    const key = `${id}:${e.course_id}`;
    rows.push(
      work(
        course,
        e,
        doneBy.get(key) ?? [],
        savedBy.get(key) ?? [],
        goalBy.get(key) ?? null,
      ).row,
    );
  }
  rows.sort((a, b) => a.courseTitle.localeCompare(b.courseTitle));
  const have = new Set(rows.map((r) => r.courseId));
  return {
    id,
    email: u.email ?? "(no email)",
    joinedAt: u.created_at ?? null,
    lastSignIn: u.last_sign_in_at ?? null,
    courses: rows,
    // Courses the learner has no enrollment in yet: the ones an admin can grant.
    grantable: [...courses.values()]
      .filter((c) => !have.has(c.id))
      .map((c) => ({ id: c.id, title: c.title })),
  };
}

// ---- 7. CSV export -----------------------------------------------------------------------------------
export async function adminExportLearners(
  body: Record<string, unknown>,
  now = Date.now(),
) {
  // The export ignores the page: it gives the whole filtered list.
  const q = parseLearnerQuery(body);
  const snap = await snapshot();
  const all = selectLearners(snap, q);
  const header = [
    "email",
    "joined",
    "last_sign_in",
    "course",
    "access",
    "source",
    "lessons_done",
    "lessons_total",
    "progress_percent",
    "stopped_at",
    "last_active",
    "goal",
  ];
  const rows: unknown[][] = [];
  for (const x of all) {
    const u = x.learner.user;
    const base = [u.email, u.createdAt, u.lastSignIn];
    if (x.considered.length === 0)
      rows.push([...base, "", "", "", "", "", "", "", "", ""]);
    for (const e of x.considered)
      rows.push([
        ...base,
        e.courseId,
        e.status,
        e.source,
        e.doneCount,
        e.total,
        e.percent,
        e.resume ? `lesson ${e.resume.lesson} step ${e.resume.step}` : "",
        e.lastActive,
        e.goal,
      ]);
  }
  return {
    filename: `learners-${new Date(now).toISOString().slice(0, 10)}.csv`,
    csv: toCsv(header, rows),
    learners: all.length,
    rows: rows.length,
  };
}

// ---- 3 + 4. Changes, each one written to the audit log --------------------------------------------------
type AuditEntry = {
  admin: string;
  action: "grant" | "revoke" | "restore" | "publish" | "unpublish" | "plan";
  targetUser?: string;
  courseId?: string;
  detail?: Record<string, unknown>;
};

// Writes the audit row. If that fails, the caller undoes its change and the action fails: an admin
// change that is not in the log must not stay.
async function audit(a: AuditEntry, undo: () => PromiseLike<unknown>) {
  const { error } = await db.from("admin_audit").insert({
    admin_email: a.admin,
    action: a.action,
    target_user: a.targetUser ?? null,
    course_id: a.courseId ?? null,
    detail: a.detail ?? {},
  });
  if (!error) return;
  console.error("admin_audit write failed", error);
  try {
    await undo();
  } catch (e) {
    console.error("could not undo the change after an audit failure", e);
  }
  throw new AdminError(
    500,
    "Could not write the audit log, so the change was not made. Please try again.",
  );
}

export async function adminSetAccess(
  body: Record<string, unknown>,
  admin: { id: string; email: string },
) {
  const mode = body.mode;
  if (mode !== "grant" && mode !== "revoke" && mode !== "restore")
    throw new AdminError(400, "Invalid mode.");
  const userId = userUuid(body.user);
  const courseId = courseSlug(body.course);
  if (mode === "revoke" && userId === admin.id)
    throw new AdminError(400, "You cannot revoke your own access.");

  const { data: course, error: ce } = await db
    .from("courses")
    .select("id")
    .eq("id", courseId)
    .maybeSingle();
  if (ce) throw ce;
  if (!course) throw new AdminError(404, "That course was not found.");

  const { data: current, error: se } = await db
    .from("enrollments")
    .select("status, source, expires_at")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (se) throw se;
  const key = { user_id: userId, course_id: courseId };

  if (mode === "grant") {
    if (
      current &&
      current.status === "active" &&
      isExpired(current.expires_at)
    ) {
      // Their time ran out: a grant gives a new full period.
      const renew = (expires: string | null) =>
        db
          .from("enrollments")
          .update({ expires_at: expires, source: "manual" })
          .eq("user_id", userId)
          .eq("course_id", courseId);
      const { error } = await renew(expiryFor(GRANT_MONTHS));
      if (error) throw error;
      await audit(
        { admin: admin.email, action: "grant", targetUser: userId, courseId },
        () => renew(current.expires_at as string),
      );
      return { ok: true };
    }
    if (current)
      throw new AdminError(
        409,
        current.status === "active"
          ? "This learner already has access."
          : "Access was revoked. Use restore instead.",
      );
    const { data: u } = await db
      .from("users")
      .select("id")
      .eq("id", userId)
      .maybeSingle();
    if (!u) throw new AdminError(404, "That learner was not found.");
    const { error } = await db.from("enrollments").insert({
      ...key,
      status: "active",
      source: "manual",
      expires_at: expiryFor(GRANT_MONTHS),
    });
    if (error) throw error;
    await audit(
      { admin: admin.email, action: "grant", targetUser: userId, courseId },
      async () =>
        db
          .from("enrollments")
          .delete()
          .eq("user_id", userId)
          .eq("course_id", courseId),
    );
    return { ok: true };
  }

  if (!current)
    throw new AdminError(404, "This learner is not enrolled in that course.");
  const from = mode === "revoke" ? "active" : "revoked";
  const to = mode === "revoke" ? "revoked" : "active";
  if (current.status !== from)
    throw new AdminError(
      409,
      mode === "revoke"
        ? "Access is already revoked."
        : "Access is already active.",
    );
  // Restoring someone whose period already ended would switch nothing on, so it starts a new period.
  // A restore that is still inside its period (or has no end date) keeps the original end date.
  const patch: Record<string, unknown> =
    mode === "restore" && isExpired(current.expires_at)
      ? { expires_at: expiryFor(GRANT_MONTHS) }
      : {};
  const set = (status: string, extra: Record<string, unknown> = {}) =>
    db
      .from("enrollments")
      .update({ status, ...extra })
      .eq("user_id", userId)
      .eq("course_id", courseId);
  const { error } = await set(to, patch);
  if (error) throw error;
  await audit(
    { admin: admin.email, action: mode, targetUser: userId, courseId },
    () =>
      set(
        from,
        "expires_at" in patch ? { expires_at: current.expires_at } : {},
      ),
  );
  return { ok: true };
}

export async function adminSetPublished(
  body: Record<string, unknown>,
  admin: { email: string },
) {
  const courseId = courseSlug(body.course);
  if (typeof body.published !== "boolean")
    throw new AdminError(400, "Invalid published value.");
  const { data: course, error: ce } = await db
    .from("courses")
    .select("id, published")
    .eq("id", courseId)
    .maybeSingle();
  if (ce) throw ce;
  if (!course) throw new AdminError(404, "That course was not found.");
  if (course.published === body.published) return { ok: true, unchanged: true }; // nothing to change, nothing to log
  const set = (published: boolean) =>
    db.from("courses").update({ published }).eq("id", courseId);
  const { error } = await set(body.published);
  if (error) throw error;
  await audit(
    {
      admin: admin.email,
      action: body.published ? "publish" : "unpublish",
      courseId,
    },
    () => set(course.published),
  );
  return { ok: true };
}

// ---- 6. Activity tab -----------------------------------------------------------------------------------
export async function adminActivity() {
  const [{ users }, courses, enrolls, subs, done, log] = await Promise.all([
    loadUsers(),
    loadCourses(),
    db
      .from("enrollments")
      .select("user_id, course_id, status, source, created_at")
      .order("created_at", { ascending: false })
      .limit(EVENT_LIMIT),
    db
      .from("subscriptions")
      .select("user_id, plan_id, source, created_at")
      .order("created_at", { ascending: false })
      .limit(EVENT_LIMIT),
    db
      .from("progress")
      .select("user_id, course_id, lesson, done_at")
      .order("done_at", { ascending: false })
      .limit(EVENT_LIMIT),
    db
      .from("admin_audit")
      .select(
        "id, admin_email, action, target_user, course_id, detail, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(EVENT_LIMIT),
  ]);
  for (const r of [enrolls, subs, done, log]) if (r.error) throw r.error;
  const { data: planRows } = await db.from("plans").select("id, name");
  const planName = new Map(
    (planRows ?? []).map((p: Row) => [p.id as string, p.name as string]),
  );
  const title = (id: string | null) =>
    id ? (courses.get(id)?.title ?? id) : null;

  const events = [
    ...[...users.values()]
      .filter((u) => u.createdAt)
      .sort((a, b) => b.createdAt!.localeCompare(a.createdAt!))
      .slice(0, EVENT_LIMIT)
      .map((u) => ({
        type: "signup",
        at: u.createdAt!,
        email: u.email,
        course: null,
        courseTitle: null,
        detail: null as string | null,
      })),
    ...(enrolls.data ?? []).map((e) => ({
      type: "enrollment",
      at: e.created_at as string,
      email: emailOf(users, e.user_id),
      course: e.course_id as string,
      courseTitle: title(e.course_id),
      detail: e.source as string,
    })),
    ...(subs.data ?? []).map((x) => ({
      type: "subscription",
      at: x.created_at as string,
      email: emailOf(users, x.user_id),
      course: null,
      courseTitle: null,
      detail: `${planName.get(x.plan_id as string) ?? x.plan_id} plan`,
    })),
    ...(done.data ?? []).map((p) => ({
      type: "completion",
      at: p.done_at as string,
      email: emailOf(users, p.user_id),
      course: p.course_id as string,
      courseTitle: title(p.course_id),
      detail: `lesson ${p.lesson}`,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, EVENT_LIMIT);

  return {
    events,
    audit: (log.data ?? []).map((a) => ({
      id: a.id as string,
      at: a.created_at as string,
      admin: a.admin_email as string,
      action: a.action as string,
      learner: a.target_user ? emailOf(users, a.target_user) : null,
      course: a.course_id as string | null,
      courseTitle: title(a.course_id),
      note: auditNote(a.action as string, a.detail),
    })),
  };
}

// A short plain sentence for the audit log. Price and duration rows are from the old per-course pricing: they
// stay in the log as history.
const moneyText = (m: unknown): string => {
  const x = m as { priceCents?: unknown; currency?: unknown } | null;
  if (!x || typeof x.priceCents !== "number" || typeof x.currency !== "string")
    return "none";
  return `${(x.priceCents / 100).toFixed(2)} ${x.currency.toUpperCase()}`;
};
const durationText = (m: unknown) =>
  m === 6 ? "6 months" : m === 12 ? "1 year" : "unknown";
function auditNote(action: string, detail: unknown): string | null {
  if (!detail || typeof detail !== "object") return null;
  if (action === "plan") {
    const d = detail as { op?: unknown; name?: unknown; changes?: unknown };
    const name = typeof d.name === "string" ? d.name : "";
    const what = typeof d.op === "string" ? d.op : "changed";
    const changes =
      Array.isArray(d.changes) && d.changes.length
        ? ` (${d.changes.join(", ")})`
        : "";
    return `Plan "${name}": ${what}${changes}`;
  }
  if (action === "duration") {
    const d = detail as { from?: unknown; to?: unknown };
    return `Access period: ${durationText(d.from)} → ${durationText(d.to)}`;
  }
  if (action !== "price") return null;
  const d = detail as { country?: unknown; from?: unknown; to?: unknown };
  const scope = typeof d.country === "string" ? d.country : "default price";
  return `${scope}: ${moneyText(d.from)} → ${moneyText(d.to)}`;
}

// ---- 7. Orders tab: money in ------------------------------------------------------------------------------
export async function adminOrders() {
  const [
    { data: orders, error: e1 },
    { data: courses, error: e2 },
    { data: users, error: e3 },
    { data: plans, error: e4 },
  ] = await Promise.all([
    db
      .from("orders")
      .select(
        "id, user_id, course_id, plan_id, amount, currency, status, payment_id, created_at, paid_at",
      )
      .order("created_at", { ascending: false })
      .limit(500),
    db.from("courses").select("id, title"),
    db.from("users").select("id, email").limit(MAX_USERS),
    db.from("plans").select("id, name"),
  ]);
  for (const e of [e1, e2, e3, e4]) if (e) throw new Error(e.message);
  const title = new Map(
    (courses ?? []).map((c: Row) => [c.id as string, c.title as string]),
  );
  const planName = new Map(
    (plans ?? []).map((p: Row) => [p.id as string, p.name as string]),
  );
  const email = new Map(
    (users ?? []).map((u: Row) => [u.id as string, u.email as string]),
  );
  const rows = (orders ?? []).filter((o: Row) => o.status !== "created");
  // Money is totalled per currency, and only for payments that were not refunded.
  const totals: Record<string, number> = {};
  for (const o of rows)
    if (o.status === "paid")
      totals[o.currency] = (totals[o.currency] ?? 0) + o.amount;
  return {
    totals,
    orders: rows.map((o: Row) => ({
      id: o.id as string,
      receiptNo: `CO-${String(o.id).slice(0, 8).toUpperCase()}`,
      email: email.get(o.user_id) ?? "(deleted)",
      // What was bought: a plan, or (older orders) a single course.
      item: o.plan_id
        ? `${planName.get(o.plan_id) ?? o.plan_id} plan`
        : (title.get(o.course_id) ?? o.course_id),
      amount: o.amount as number,
      currency: o.currency as string,
      status: o.status as "paid" | "refunded",
      paymentId: o.payment_id as string | null,
      paidAt: (o.paid_at ?? o.created_at) as string,
    })),
  };
}

// ---- 8. Plans: what is for sale -------------------------------------------------------------------------
// A plan is a name, a few feature lines, a price, a period and the courses it covers. Learners pay for a plan,
// never for a single course.
//
// Only two-decimal currencies: the price is kept in the smallest unit (paise, cents), and the checkout and the
// database both assume 100 of them make one whole unit. Razorpay must also have the currency switched on.
const CURRENCIES = [
  "inr",
  "usd",
  "eur",
  "gbp",
  "aed",
  "sgd",
  "aud",
  "cad",
] as const;
const MAX_PRICE = 10_000_000; // in the smallest unit (paise): 1,00,000.00
const MIN_PRICE = 100; // Razorpay does not take orders below 1.00 of the currency
const MAX_FEATURES = 12;
const MAX_FEATURE_LENGTH = 120;
const MAX_NAME_LENGTH = 60;
// The database has a budget of queries per request (see DB_PAGE), and every course of a plan is one write.
const MAX_PLAN_COURSES = 30;

type PriceInput = { priceCents: number; currency: string };
type PlanInput = PriceInput & {
  name: string;
  features: string[];
  courseIds: string[];
  durationMonths: number;
  seats: number;
};

// A typo like 4.99 instead of 499 would put a plan on sale for pennies. A change to an EXISTING price that is
// five times higher, five times lower or in another currency must be confirmed on purpose (the screen asks, then
// sends confirm: true).
export function isBigChange(
  prev: PriceInput | null,
  next: PriceInput,
): boolean {
  if (!prev || prev.priceCents === 0 || next.priceCents === 0) return false;
  if (prev.currency.toLowerCase() !== next.currency.toLowerCase()) return true;
  const ratio = next.priceCents / prev.priceCents;
  return ratio < 0.2 || ratio > 5;
}

// Plain text only, one line: no control characters, no angle brackets (these lines end up on public pages).
const cleanLine = (v: unknown, max: number, what: string): string => {
  if (typeof v !== "string") throw new AdminError(400, `Invalid ${what}.`);
  const t = v.replace(/\s+/g, " ").trim();
  // eslint-disable-next-line no-control-regex
  if (!t || t.length > max || /[<>\u0000-\u001f\u007f]/.test(t))
    throw new AdminError(
      400,
      `Invalid ${what}. Use plain text, up to ${max} characters.`,
    );
  return t;
};

// Reads and checks a plan from the request. Nothing else is trusted: a wrong type, a fraction, a negative or
// huge number, an unknown currency or period is refused before the database is touched.
function planInput(body: Record<string, unknown>): PlanInput {
  const name = cleanLine(body.name, MAX_NAME_LENGTH, "plan name");
  if (!Array.isArray(body.features) || body.features.length > MAX_FEATURES)
    throw new AdminError(400, `Add up to ${MAX_FEATURES} features.`);
  const features = body.features
    .filter((f) => !(typeof f === "string" && f.trim() === "")) // blank lines are just ignored
    .map((f) => cleanLine(f, MAX_FEATURE_LENGTH, "feature"));
  if (!Array.isArray(body.courseIds))
    throw new AdminError(400, "Choose the courses of this plan.");
  const courseIds = [...new Set(body.courseIds.map((c) => courseSlug(c)))];
  if (courseIds.length === 0)
    throw new AdminError(400, "Choose at least one course for this plan.");
  if (courseIds.length > MAX_PLAN_COURSES)
    throw new AdminError(
      400,
      `A plan can cover up to ${MAX_PLAN_COURSES} courses.`,
    );
  const price = body.priceCents;
  if (
    typeof price !== "number" ||
    !Number.isInteger(price) ||
    price < MIN_PRICE ||
    price > MAX_PRICE
  )
    throw new AdminError(400, "Invalid price. The lowest price is 1.00.");
  const currency =
    typeof body.currency === "string" ? body.currency.toLowerCase() : "";
  if (!(CURRENCIES as readonly string[]).includes(currency))
    throw new AdminError(400, "Invalid currency.");
  if (!isPlanDuration(body.durationMonths))
    throw new AdminError(400, "Choose 1, 3, 6 or 12 months.");
  const seats = body.seats ?? 1;
  if (
    typeof seats !== "number" ||
    !Number.isInteger(seats) ||
    seats < 1 ||
    seats > 100
  )
    throw new AdminError(400, "Accounts must be a number from 1 to 100.");
  return {
    name,
    features,
    courseIds,
    seats,
    priceCents: price,
    currency,
    durationMonths: body.durationMonths,
  };
}

function planTableProblem(e: { message: string }): never {
  if (/no such table/i.test(e.message))
    throw new AdminError(
      503,
      "Plans are not set up yet. Run: npm run db:migrate",
    );
  throw new Error(e.message);
}

// "Pro Plan (India)" -> "pro-plan-india". The id is made once, from the first name, and never changes after that.
const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "") || "plan";

export async function adminPlans() {
  const [plans, links, courses, subs] = await Promise.all([
    db
      .from("plans")
      .select(
        "id, name, features, price_cents, currency, duration_months, seats, published, sort",
      )
      .order("sort")
      .order("created_at"),
    db.from("plan_courses").select("plan_id, course_id"),
    db.from("courses").select("id, title, published").order("sort"),
    db
      .from("subscriptions")
      .select("plan_id, status, expires_at")
      .limit(100_000),
  ]);
  if (plans.error) planTableProblem(plans.error);
  for (const r of [links, courses, subs])
    if (r.error) planTableProblem(r.error);
  const idsOf = new Map<string, string[]>();
  for (const l of links.data ?? []) {
    const list = idsOf.get(l.plan_id) ?? [];
    list.push(l.course_id);
    idsOf.set(l.plan_id, list);
  }
  const live = new Map<string, number>();
  const ever = new Map<string, number>();
  for (const sub of subs.data ?? []) {
    ever.set(sub.plan_id, (ever.get(sub.plan_id) ?? 0) + 1);
    if (sub.status === "active" && !isExpired(sub.expires_at))
      live.set(sub.plan_id, (live.get(sub.plan_id) ?? 0) + 1);
  }
  const order = new Map(
    (courses.data ?? []).map((c: Row, i: number) => [c.id as string, i]),
  );
  return {
    currencies: CURRENCIES.map((c) => c.toUpperCase()),
    courses: (courses.data ?? []).map((c: Row) => ({
      id: c.id as string,
      title: c.title as string,
      published: c.published as boolean,
    })),
    plans: (plans.data ?? []).map((p: Row) => ({
      id: p.id as string,
      name: p.name as string,
      features: (Array.isArray(p.features) ? p.features : []) as string[],
      priceCents: p.price_cents as number,
      currency: String(p.currency).toUpperCase(),
      durationMonths: p.duration_months as number,
      seats: p.seats as number,
      published: p.published as boolean,
      courseIds: (idsOf.get(p.id) ?? []).sort(
        (a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0),
      ),
      subscribers: live.get(p.id) ?? 0,
      everSubscribed: ever.get(p.id) ?? 0,
    })),
  };
}

type PlanRow = {
  name: string;
  features: string[];
  price_cents: number;
  currency: string;
  duration_months: number;
  seats: number;
  published: boolean;
};
const writePlan = (id: string, v: PlanRow) =>
  db
    .from("plans")
    .update({
      name: v.name,
      features: v.features,
      price_cents: v.price_cents,
      currency: v.currency,
      duration_months: v.duration_months,
      seats: v.seats,
      published: v.published,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

// Creates a plan (no `id`) or changes one (`id`). The courses are replaced as a whole: the plan ends up covering
// exactly the courses chosen. Changing the courses of a plan changes it for people already subscribed, at once.
export async function adminSavePlan(
  body: Record<string, unknown>,
  admin: { email: string },
) {
  const next = planInput(body);
  const creating = body.id === undefined || body.id === null || body.id === "";
  const id = creating
    ? ""
    : (() => {
        if (typeof body.id !== "string" || !PLAN_ID.test(body.id))
          throw new AdminError(400, "Invalid plan.");
        return body.id;
      })();

  // Every chosen course must exist.
  const { data: found, error: fe } = await db
    .from("courses")
    .select("id")
    .in("id", next.courseIds);
  if (fe) throw fe;
  if ((found ?? []).length !== next.courseIds.length)
    throw new AdminError(404, "One of the chosen courses was not found.");

  if (creating) {
    // The id comes from the name; if it is taken, a number is added.
    const base = slugOf(next.name);
    let planId = base;
    for (let n = 2; n < 20; n++) {
      const { data: clash, error } = await db
        .from("plans")
        .select("id")
        .eq("id", planId)
        .maybeSingle();
      if (error) planTableProblem(error);
      if (!clash) break;
      planId = `${base}-${n}`;
    }
    const { data: last } = await db
      .from("plans")
      .select("sort")
      .order("sort", { ascending: false })
      .limit(1);
    const { error } = await db.from("plans").insert({
      id: planId,
      name: next.name,
      features: next.features,
      price_cents: next.priceCents,
      currency: next.currency,
      duration_months: next.durationMonths,
      seats: next.seats,
      published: body.published === true,
      sort: ((last?.[0]?.sort as number | undefined) ?? 0) + 1,
    });
    if (error) planTableProblem(error);
    for (const courseId of next.courseIds) {
      const { error: le } = await db
        .from("plan_courses")
        .insert({ plan_id: planId, course_id: courseId });
      if (le) {
        await db.from("plan_courses").delete().eq("plan_id", planId);
        await db.from("plans").delete().eq("id", planId); // never leave a half-made plan behind
        planTableProblem(le);
      }
    }
    await audit(
      {
        admin: admin.email,
        action: "plan",
        detail: { op: "created", id: planId, name: next.name },
      },
      async () => {
        await db.from("plan_courses").delete().eq("plan_id", planId);
        await db.from("plans").delete().eq("id", planId);
      },
    );
    return { ok: true, id: planId };
  }

  const [{ data: plan, error: pe }, { data: links, error: le }] =
    await Promise.all([
      db
        .from("plans")
        .select(
          "id, name, features, price_cents, currency, duration_months, seats, published",
        )
        .eq("id", id)
        .maybeSingle(),
      db.from("plan_courses").select("course_id").eq("plan_id", id),
    ]);
  if (pe) planTableProblem(pe);
  if (le) planTableProblem(le);
  if (!plan) throw new AdminError(404, "That plan was not found.");
  const prev = plan as PlanRow;
  const prevPrice = { priceCents: prev.price_cents, currency: prev.currency };
  const nextPrice = { priceCents: next.priceCents, currency: next.currency };
  if (isBigChange(prevPrice, nextPrice) && body.confirm !== true)
    throw new AdminError(
      409,
      "This is a big price change. Please confirm it, then save again.",
    );

  const before = new Set((links ?? []).map((l: Row) => l.course_id as string));
  const after = new Set(next.courseIds);
  const added = next.courseIds.filter((c) => !before.has(c));
  const removed = [...before].filter((c) => !after.has(c));
  const row: PlanRow = {
    name: next.name,
    features: next.features,
    price_cents: next.priceCents,
    currency: next.currency,
    duration_months: next.durationMonths,
    seats: body.seats === undefined ? prev.seats : next.seats,
    published:
      typeof body.published === "boolean" ? body.published : prev.published,
  };
  const changes: string[] = [];
  if (prev.name !== row.name)
    changes.push(`name "${prev.name}" → "${row.name}"`);
  if (prev.price_cents !== row.price_cents || prev.currency !== row.currency)
    changes.push(`price ${moneyText(prevPrice)} → ${moneyText(nextPrice)}`);
  if (prev.duration_months !== row.duration_months)
    changes.push(
      `period ${prev.duration_months} → ${row.duration_months} months`,
    );
  if (prev.seats !== row.seats)
    changes.push(`accounts ${prev.seats} → ${row.seats}`);
  if (JSON.stringify(prev.features) !== JSON.stringify(row.features))
    changes.push("features");
  if (added.length)
    changes.push(
      `added ${added.length} course${added.length === 1 ? "" : "s"}`,
    );
  if (removed.length)
    changes.push(
      `removed ${removed.length} course${removed.length === 1 ? "" : "s"}`,
    );
  if (prev.published !== row.published)
    changes.push(row.published ? "published" : "unpublished");
  if (changes.length === 0) return { ok: true, id, unchanged: true }; // nothing to change, nothing to log

  const { error } = await writePlan(id, row);
  if (error) planTableProblem(error);
  for (const c of removed) {
    const { error: de } = await db
      .from("plan_courses")
      .delete()
      .eq("plan_id", id)
      .eq("course_id", c);
    if (de) throw de;
  }
  for (const c of added) {
    const { error: ie } = await db
      .from("plan_courses")
      .insert({ plan_id: id, course_id: c });
    if (ie) throw ie;
  }
  await audit(
    {
      admin: admin.email,
      action: "plan",
      detail: { op: "changed", id, name: row.name, changes },
    },
    async () => {
      await writePlan(id, prev);
      for (const c of added)
        await db
          .from("plan_courses")
          .delete()
          .eq("plan_id", id)
          .eq("course_id", c);
      for (const c of removed)
        await db.from("plan_courses").insert({ plan_id: id, course_id: c });
    },
  );
  return { ok: true, id };
}

// Puts a plan on sale or takes it off sale. Learners who are already subscribed keep it either way.
export async function adminSetPlanPublished(
  body: Record<string, unknown>,
  admin: { email: string },
) {
  if (typeof body.plan !== "string" || !PLAN_ID.test(body.plan))
    throw new AdminError(400, "Invalid plan.");
  if (typeof body.published !== "boolean")
    throw new AdminError(400, "Invalid published value.");
  const id = body.plan;
  const { data: plan, error } = await db
    .from("plans")
    .select("id, name, published")
    .eq("id", id)
    .maybeSingle();
  if (error) planTableProblem(error);
  if (!plan) throw new AdminError(404, "That plan was not found.");
  if (plan.published === body.published) return { ok: true, unchanged: true };
  if (body.published) {
    const { data: links, error: le } = await db
      .from("plan_courses")
      .select("course_id")
      .eq("plan_id", id);
    if (le) throw le;
    if ((links ?? []).length === 0)
      throw new AdminError(
        409,
        "Choose at least one course before you publish this plan.",
      );
  }
  const set = (published: boolean) =>
    db.from("plans").update({ published }).eq("id", id);
  const { error: ue } = await set(body.published);
  if (ue) throw ue;
  await audit(
    {
      admin: admin.email,
      action: "plan",
      detail: {
        op: body.published ? "published" : "unpublished",
        id,
        name: plan.name,
      },
    },
    () => set(plan.published as boolean),
  );
  return { ok: true };
}

// A plan nobody ever subscribed to can be deleted. Once someone has it, it can only be taken off sale (their
// records and their access depend on it).
export async function adminDeletePlan(
  body: Record<string, unknown>,
  admin: { email: string },
) {
  if (typeof body.plan !== "string" || !PLAN_ID.test(body.plan))
    throw new AdminError(400, "Invalid plan.");
  const id = body.plan;
  const { data: plan, error } = await db
    .from("plans")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) planTableProblem(error);
  if (!plan) throw new AdminError(404, "That plan was not found.");
  const { data: links } = await db
    .from("plan_courses")
    .select("course_id")
    .eq("plan_id", id);
  const { count, error: ce } = await db
    .from("subscriptions")
    .select("plan_id", { count: "exact", head: true })
    .eq("plan_id", id);
  if (ce) throw ce;
  if ((count ?? 0) > 0)
    throw new AdminError(
      409,
      "Learners have subscribed to this plan, so it cannot be deleted. Take it off sale instead.",
    );
  const { error: ld } = await db
    .from("plan_courses")
    .delete()
    .eq("plan_id", id); // its course list first
  if (ld) throw ld;
  const { error: de } = await db.from("plans").delete().eq("id", id);
  if (de) {
    for (const l of links ?? [])
      await db
        .from("plan_courses")
        .insert({ plan_id: id, course_id: l.course_id });
    throw de;
  }
  await audit(
    {
      admin: admin.email,
      action: "plan",
      detail: { op: "deleted", id, name: plan.name },
    },
    async () => {
      await db.from("plans").insert(plan); // put the plan and its course list back
      for (const l of links ?? [])
        await db
          .from("plan_courses")
          .insert({ plan_id: id, course_id: l.course_id });
    },
  );
  return { ok: true };
}
