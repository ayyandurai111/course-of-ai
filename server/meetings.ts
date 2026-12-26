// Group study meetings (the dashboard's "Group study" tab).
//
// A meeting belongs to ONE team plan. Whoever is on that team (the buyer, or a member the buyer added) may make one:
// a name, a course, a start time (now or later) and the teammates it is for. Those teammates see it as a card on their
// own dashboard, with a Join button and, until it starts, a live countdown. The link /study?meeting=<id> can be shared,
// but it only opens for the maker and the picked people, while they are still on the team. That is checked on every
// request, exactly like course access, so removing a member or ending a plan locks them out on their next call.
//
// The call itself is the website's own WebRTC room (rtc.ts) and the "follow the leader" lesson (study.ts). Each meeting
// has its own room: they are keyed with plan_id = "m-<id>" (see meetingAccess), so two meetings never share a call.
import { db } from "./db.ts";
import { isExpired } from "./dates.ts";
import { getEnv } from "./env.ts";
import { planAccessFor } from "./plans.ts";
import { StudyError, safeImage } from "./studyCommon.ts";

// A meeting opens for joining this long before it starts (a waiting room), and is over this long after it starts.
export const EARLY_MS = 10 * 60_000;
export const DURATION_MS = 4 * 3_600_000;
const MAX_TITLE = 60;
const MAX_INVITED = 5; // the call holds 6 people: the creator and five more
const MAX_OPEN = 10; // meetings one person may have open at the same time
const MAX_AHEAD_MS = 60 * 86_400_000;
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MEETING_ID = /^[a-f0-9]{20}$/;

type Row = Record<string, unknown>;

export type Person = { id: string; name: string; image: string };
type Team = {
  ownerId: string;
  planId: string;
  planName: string;
  by: string | null; // the buyer's email when the plan was shared with me
};
type MeetingRow = {
  id: string;
  owner_id: string;
  plan_id: string;
  creator_id: string;
  title: string;
  course_id: string;
  starts_at: number;
  created_at: number;
};

// ---- Teams ------------------------------------------------------------------------------------------------------

// The team plans this person is on right now (their own, and ones shared with them). Single-seat plans are not teams.
async function myTeams(userId: string): Promise<Team[]> {
  const { subscriptions } = await planAccessFor(userId);
  const now = Date.now();
  const live = (subscriptions ?? []).filter(
    (s: Row) =>
      s.status === "active" && !isExpired(s.expires_at as string, now),
  );
  if (live.length === 0) return [];
  const { data: plans, error } = await db
    .from("plans")
    .select("id, name, seats")
    .in("id", [...new Set(live.map((s: Row) => s.plan_id as string))]);
  if (error) throw new Error(error.message);
  const seen = new Set<string>();
  const out: Team[] = [];
  for (const s of live as Row[]) {
    const plan = plans?.find((p: Row) => p.id === s.plan_id);
    if (!plan || (plan.seats as number) < 2) continue;
    const ownerId = (s.shared_by ? s.owner_id : userId) as string;
    const key = `${ownerId}|${s.plan_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ownerId,
      planId: s.plan_id as string,
      planName: plan.name as string,
      by: s.shared_by ? String(s.shared_by) : null,
    });
  }
  return out;
}

const cleanName = (raw: unknown, email: unknown) => {
  const name = String(raw ?? "")
    .replace(/\p{Cc}/gu, "")
    .trim()
    .slice(0, 40);
  return (
    name ||
    String(email ?? "")
      .split("@")[0]
      .slice(0, 40) ||
    "Learner"
  );
};

async function readPeople(ids: string[]): Promise<Map<string, Person>> {
  const out = new Map<string, Person>();
  const list = [...new Set(ids)].slice(0, 60);
  if (list.length === 0) return out;
  const { results } = await getEnv()
    .DB.prepare(
      `SELECT id, name, email, image FROM users WHERE id IN (${list.map((_, i) => `?${i + 1}`).join(",")})`,
    )
    .bind(...list)
    .all<Row>();
  for (const u of results ?? [])
    out.set(u.id as string, {
      id: u.id as string,
      name: cleanName(u.name, u.email),
      image: safeImage(u.image),
    });
  return out;
}

// The caller's own name and picture, taken from their Google account (never typed in the meeting room).
export async function personOf(userId: string): Promise<Person> {
  const found = (await readPeople([userId])).get(userId);
  return found ?? { id: userId, name: "Learner", image: "" };
}

// Everyone on a team who has an account here: the buyer and the members who signed in. (Not the caller.)
async function teamPeople(t: Team, exceptId: string): Promise<Person[]> {
  const d1 = getEnv().DB;
  const { results: mem } = await d1
    .prepare(
      "SELECT email FROM plan_members WHERE owner_id = ?1 AND plan_id = ?2",
    )
    .bind(t.ownerId, t.planId)
    .all<{ email: string }>();
  const emails = (mem ?? []).map((m) => m.email).slice(0, 50);
  const marks = emails.map((_, i) => `?${i + 2}`).join(",");
  const { results } = await d1
    .prepare(
      `SELECT id, name, email, image FROM users WHERE id = ?1${
        emails.length
          ? ` OR (email_verified = 1 AND lower(email) IN (${marks}))`
          : ""
      }`,
    )
    .bind(t.ownerId, ...emails)
    .all<Row>();
  return (results ?? [])
    .filter((u) => u.id !== exceptId)
    .map((u) => ({
      id: u.id as string,
      name: cleanName(u.name, u.email),
      image: safeImage(u.image),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The team plans this person can start a meeting on, each with the teammates they can pick.
export async function meetingTeams(userId: string) {
  const teams = await myTeams(userId);
  return {
    teams: await Promise.all(
      teams.map(async (t) => ({
        plan: t.planId,
        by: t.by,
        planName: t.planName,
        people: await teamPeople(t, userId),
      })),
    ),
  };
}

// ---- Reading meetings ---------------------------------------------------------------------------------------------

export type MeetingView = {
  id: string;
  title: string;
  course: { id: string; title: string };
  startsAt: number;
  endsAt: number;
  creator: Person;
  mine: boolean;
  /** The maker, or the buyer of the team plan: the two people the server lets delete it. */
  canDelete: boolean;
  members: Person[];
};

async function toViews(
  rows: MeetingRow[],
  userId: string,
): Promise<MeetingView[]> {
  if (rows.length === 0) return [];
  const d1 = getEnv().DB;
  const ids = rows.map((r) => r.id);
  const { results: links } = await d1
    .prepare(
      `SELECT meeting_id, user_id FROM meeting_members WHERE meeting_id IN (${ids.map((_, i) => `?${i + 1}`).join(",")})`,
    )
    .bind(...ids)
    .all<{ meeting_id: string; user_id: string }>();
  const people = await readPeople([
    ...rows.map((r) => r.creator_id),
    ...(links ?? []).map((l) => l.user_id),
  ]);
  const courseIds = [...new Set(rows.map((r) => r.course_id))];
  const { data: courses, error } = await db
    .from("courses")
    .select("id, title")
    .in("id", courseIds);
  if (error) throw new Error(error.message);
  const unknown = (id: string): Person => ({ id, name: "Learner", image: "" });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    course: {
      id: r.course_id,
      title:
        (courses?.find((c: Row) => c.id === r.course_id)?.title as string) ??
        r.course_id,
    },
    startsAt: r.starts_at,
    endsAt: r.starts_at + DURATION_MS,
    creator: people.get(r.creator_id) ?? unknown(r.creator_id),
    mine: r.creator_id === userId,
    canDelete: r.creator_id === userId || r.owner_id === userId,
    members: (links ?? [])
      .filter((l) => l.meeting_id === r.id)
      .map((l) => people.get(l.user_id) ?? unknown(l.user_id)),
  }));
}

const columns =
  "id, owner_id, plan_id, creator_id, title, course_id, starts_at, created_at";

// The meetings on my dashboard: ones I made and ones I was picked for, still on my team, not over yet.
export async function listMeetings(userId: string) {
  const now = Date.now();
  // Housekeeping must never stop the list from showing.
  await sweep(now).catch((e) => console.error("meeting sweep failed", e));
  const teams = await myTeams(userId);
  if (teams.length === 0) return { now, meetings: [] as MeetingView[] };
  const { results } = await getEnv()
    .DB.prepare(
      `SELECT ${columns} FROM meetings
       WHERE starts_at > ?2
         AND (creator_id = ?1 OR id IN (SELECT meeting_id FROM meeting_members WHERE user_id = ?1))
       ORDER BY starts_at, id LIMIT 50`,
    )
    .bind(userId, now - DURATION_MS)
    .all<MeetingRow>();
  const keys = new Set(teams.map((t) => `${t.ownerId}|${t.planId}`));
  const rows = (results ?? []).filter((r) =>
    keys.has(`${r.owner_id}|${r.plan_id}`),
  );
  return { now, meetings: await toViews(rows, userId) };
}

async function readMeeting(id: string) {
  if (!MEETING_ID.test(id)) return null;
  return getEnv()
    .DB.prepare(`SELECT ${columns} FROM meetings WHERE id = ?1`)
    .bind(id)
    .first<MeetingRow>();
}

// Whether this person may open the meeting right now. Throws when not. `early: true` (the call itself) also refuses
// before the waiting room opens. The scope it returns is what the call and the "follow the leader" rows are keyed
// with, in the same shape as study.ts's teamOf.
export async function meetingAccess(
  userId: string,
  id: string,
  opts: { early?: boolean } = {},
) {
  const row = await readMeeting(id);
  const now = Date.now();
  if (!row || now >= row.starts_at + DURATION_MS)
    throw new StudyError(404, "This meeting was not found or has ended.");
  const team = (await myTeams(userId)).find(
    (t) => t.ownerId === row.owner_id && t.planId === row.plan_id,
  );
  if (!team)
    throw new StudyError(
      403,
      "This meeting is only for the team that made it.",
    );
  // Only the maker and the people they picked. Being on the same team is not enough, even with the link.
  const invited =
    row.creator_id === userId ||
    !!(await getEnv()
      .DB.prepare(
        "SELECT 1 FROM meeting_members WHERE meeting_id = ?1 AND user_id = ?2",
      )
      .bind(row.id, userId)
      .first());
  if (!invited)
    throw new StudyError(
      403,
      "You were not added to this meeting. Ask the person who made it.",
    );
  if (opts.early && now < row.starts_at - EARLY_MS)
    throw new StudyError(403, "This meeting has not opened yet.");
  return {
    ownerId: row.owner_id,
    planId: `m-${row.id}`,
    planName: row.title,
    row,
  };
}

// body: { id }  One meeting, for the page of a shared link (it shows the waiting room before the start).
export async function getMeeting(userId: string, body: Row) {
  const id = typeof body.id === "string" ? body.id : "";
  const { row } = await meetingAccess(userId, id);
  const [meeting] = await toViews([row], userId);
  return { now: Date.now(), meeting, me: await personOf(userId) };
}

// ---- Making and removing ------------------------------------------------------------------------------------------

const hex20 = () =>
  [...crypto.getRandomValues(new Uint8Array(10))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

// Forget meetings that ended long ago, meetings whose team plan no longer exists (plan deleted, buyer's account
// deleted), and the call rows they left behind. Runs when someone makes or lists meetings, so it does not wait
// for the next new meeting.
const GONE =
  "starts_at < ?1 OR NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = meetings.owner_id AND s.plan_id = meetings.plan_id)";
async function sweep(now: number) {
  const d1 = getEnv().DB;
  const cutoff = now - 2 * 86_400_000;
  await d1.batch([
    d1
      .prepare(
        `DELETE FROM meeting_members WHERE meeting_id IN (SELECT id FROM meetings WHERE ${GONE})`,
      )
      .bind(cutoff),
    d1.prepare(`DELETE FROM meetings WHERE ${GONE}`).bind(cutoff),
    ...["study_peers", "study_signals", "study_sessions"].map((table) =>
      d1.prepare(
        `DELETE FROM ${table} WHERE plan_id LIKE 'm-%' AND plan_id NOT IN (SELECT 'm-' || id FROM meetings)`,
      ),
    ),
  ]);
}

// body: { plan, by?, title, course, startsAt?, members: [userId] }
export async function createMeeting(userId: string, body: Row) {
  const plan = typeof body.plan === "string" ? body.plan : "";
  const by =
    typeof body.by === "string" && body.by ? body.by.trim().toLowerCase() : "";
  const team = (await myTeams(userId)).find(
    (t) =>
      t.planId === plan && (by ? (t.by ?? "").toLowerCase() === by : !t.by),
  );
  if (!team)
    throw new StudyError(
      403,
      "You need an active team plan to make a meeting.",
    );

  const title = String(body.title ?? "")
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!title || title.length > MAX_TITLE)
    throw new StudyError(
      400,
      `Give the meeting a name (up to ${MAX_TITLE} letters).`,
    );

  const course = typeof body.course === "string" ? body.course : "";
  if (!SLUG.test(course)) throw new StudyError(400, "Pick a course.");
  const { courses } = await planAccessFor(userId);
  if (!courses.has(course))
    throw new StudyError(403, "You do not have this course.");

  const now = Date.now();
  let startsAt = now;
  if (body.startsAt !== undefined && body.startsAt !== null) {
    if (!Number.isInteger(body.startsAt))
      throw new StudyError(400, "Pick a valid time.");
    startsAt = Math.max(now, body.startsAt as number);
    if ((body.startsAt as number) < now - 5 * 60_000)
      throw new StudyError(400, "Pick a time that has not passed yet.");
    if (startsAt > now + MAX_AHEAD_MS)
      throw new StudyError(400, "Pick a time within the next 60 days.");
  }

  // Only teammates can be picked, and the creator is always in.
  const wanted = Array.isArray(body.members)
    ? [...new Set(body.members.filter((m) => typeof m === "string"))]
    : [];
  const people = new Set((await teamPeople(team, userId)).map((p) => p.id));
  if (wanted.some((m) => !people.has(m as string)))
    throw new StudyError(400, "Pick people from your team.");
  if (wanted.length > MAX_INVITED)
    throw new StudyError(400, `A meeting holds ${MAX_INVITED + 1} people.`);

  await sweep(now);
  const d1 = getEnv().DB;
  const open = await d1
    .prepare(
      "SELECT COUNT(*) AS n FROM meetings WHERE creator_id = ?1 AND starts_at > ?2",
    )
    .bind(userId, now - DURATION_MS)
    .first<{ n: number }>();
  if ((open?.n ?? 0) >= MAX_OPEN)
    throw new StudyError(
      429,
      `You have ${MAX_OPEN} meetings open. Delete one to make another.`,
    );

  const id = hex20();
  await d1.batch([
    d1
      .prepare(
        `INSERT INTO meetings (id, owner_id, plan_id, creator_id, title, course_id, starts_at, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
      )
      .bind(
        id,
        team.ownerId,
        team.planId,
        userId,
        title,
        course,
        startsAt,
        now,
      ),
    ...wanted.map((m) =>
      d1
        .prepare(
          "INSERT INTO meeting_members (meeting_id, user_id) VALUES (?1, ?2)",
        )
        .bind(id, m),
    ),
  ]);
  const [meeting] = await toViews(
    [
      {
        id,
        owner_id: team.ownerId,
        plan_id: team.planId,
        creator_id: userId,
        title,
        course_id: course,
        starts_at: startsAt,
        created_at: now,
      },
    ],
    userId,
  );
  return { now, meeting };
}

// body: { id }  The person who made it (or the buyer of the team plan) can delete it.
export async function deleteMeeting(userId: string, body: Row) {
  const id = typeof body.id === "string" ? body.id : "";
  const row = await readMeeting(id);
  if (!row) return { ok: true as const };
  if (row.creator_id !== userId && row.owner_id !== userId)
    throw new StudyError(403, "Only the person who made it can delete it.");
  const d1 = getEnv().DB;
  await d1.batch([
    d1.prepare("DELETE FROM meeting_members WHERE meeting_id = ?1").bind(id),
    d1.prepare("DELETE FROM meetings WHERE id = ?1").bind(id),
    ...["study_peers", "study_signals", "study_sessions"].map((table) =>
      d1.prepare(`DELETE FROM ${table} WHERE plan_id = ?1`).bind(`m-${id}`),
    ),
  ]);
  return { ok: true as const };
}
