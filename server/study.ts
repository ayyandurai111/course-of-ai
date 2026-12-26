// Group study: one free live-meeting room per team plan, for the buyer and the members they added.
//
// The video call itself is Jitsi Meet (https://meet.jit.si): free, no account, no API key, nothing to pay or host.
// This file only decides WHO may get the room and what it is called. The room name is a keyed hash of the buyer's id
// and the plan id, so it cannot be guessed from an email or a plan name, and it is the same for the whole team.
// The check is repeated on every request, exactly like course access: when a plan ends or a member is removed, the
// next request is refused.
import { db } from "./db.ts";
import { isExpired } from "./dates.ts";
import { getEnv } from "./env.ts";
import { planAccessFor, planIdOf } from "./plans.ts";
import { StudyError } from "./studyCommon.ts";
import { meetingAccess, personOf } from "./meetings.ts";

export { StudyError };

const hex = (bytes: ArrayBuffer) =>
  [...new Uint8Array(bytes)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

// The same team always gets the same room; nobody else can work the name out.
export async function roomNameFor(ownerId: string, planId: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getEnv().BETTER_AUTH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(`study-room:${ownerId}:${planId}`),
  );
  return `CourseOfAI-${hex(mac).slice(0, 32)}`;
}

// Who is on this team? Returns the room owner and the plan, or throws. Checked on every call.
// A meeting from the dashboard's Group study tab is addressed as plan = "meeting:<id>". It has its own room, and the
// same rule as everything else here: only people on the team that made it, checked on every call.
const MEETING_TARGET = /^meeting:([a-f0-9]{20})$/;

export async function teamOf(userId: string, body: Record<string, unknown>) {
  const meeting =
    typeof body.plan === "string" ? MEETING_TARGET.exec(body.plan) : null;
  if (meeting) return meetingAccess(userId, meeting[1], { early: true });
  const planId = planIdOf(body.plan);
  if (!planId) throw new StudyError(400, "Invalid plan.");
  const by =
    typeof body.by === "string" && body.by ? body.by.trim().toLowerCase() : "";

  const { subscriptions } = await planAccessFor(userId);
  const now = Date.now();
  const sub = (subscriptions ?? []).find(
    (s) =>
      s.plan_id === planId &&
      s.status === "active" &&
      !isExpired(s.expires_at as string, now) &&
      (by ? String(s.shared_by ?? "").toLowerCase() === by : !s.shared_by),
  );
  if (!sub) throw new StudyError(403, "You need an active team plan to join.");

  const { data: plan, error } = await db
    .from("plans")
    .select("name, seats")
    .eq("id", planId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!plan || plan.seats < 2)
    throw new StudyError(403, "Group study is for team plans.");

  const ownerId = (sub.shared_by ? sub.owner_id : userId) as string;
  return { ownerId, planId, planName: plan.name as string };
}

// body: { plan, by? }  `by` is the buyer's email when the plan was shared with me (leave out for my own plan).
export async function studyRoom(userId: string, body: Record<string, unknown>) {
  const t = await teamOf(userId, body);
  return {
    room: await roomNameFor(t.ownerId, t.planId),
    planName: t.planName,
    // The caller's Google name and picture: the room never asks anybody to type a name.
    me: await personOf(userId),
  };
}

// ---- Follow the leader ----------------------------------------------------------------------------------------
// The leader's place is a heartbeat. Past LEASE_MS without one, the session counts as nobody's and anyone may lead.
export const LEASE_MS = 45_000;
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

type SessionRow = {
  host_id: string;
  host_name: string;
  course_id: string;
  lesson: number;
  step: number;
  updated_at: number;
};

function view(row: SessionRow | null, userId: string, now = Date.now()) {
  const live = !!row && !!row.host_id && now - row.updated_at < LEASE_MS;
  if (!row || !live) return { live: false as const };
  return {
    live: true as const,
    mine: row.host_id === userId,
    hostName: row.host_name,
    course: row.course_id,
    lesson: row.lesson,
    step: row.step,
  };
}

async function readSession(ownerId: string, planId: string) {
  return getEnv()
    .DB.prepare(
      "SELECT host_id, host_name, course_id, lesson, step, updated_at FROM study_sessions WHERE owner_id = ?1 AND plan_id = ?2",
    )
    .bind(ownerId, planId)
    .first<SessionRow>();
}

// body: { plan, by? }  What the leader is looking at right now (the page asks every few seconds).
export async function studyState(
  userId: string,
  body: Record<string, unknown>,
) {
  const t = await teamOf(userId, body);
  return { session: view(await readSession(t.ownerId, t.planId), userId) };
}

// body: { plan, by?, name?, course, lesson, step }  Become the leader, or move the leader's place (also the heartbeat).
// { release: true } stops leading. One statement decides, so two people pressing "Lead" at once cannot both win.
export async function studyLead(userId: string, body: Record<string, unknown>) {
  const t = await teamOf(userId, body);
  const d1 = getEnv().DB;
  const now = Date.now();
  if (body.release === true) {
    await d1
      .prepare(
        "DELETE FROM study_sessions WHERE owner_id = ?1 AND plan_id = ?2 AND host_id = ?3",
      )
      .bind(t.ownerId, t.planId, userId)
      .run();
    return { session: { live: false as const } };
  }
  const course = typeof body.course === "string" ? body.course : "";
  const lesson = Number(body.lesson ?? 0);
  const step = Number(body.step ?? 1);
  if (
    !SLUG.test(course) ||
    !Number.isInteger(lesson) ||
    lesson < 0 ||
    lesson > 1000 ||
    !Number.isInteger(step) ||
    step < 1 ||
    step > 200
  )
    throw new StudyError(400, "Invalid lesson.");
  // From the Google account, never from the request (nobody can lead under someone else's name).
  const { name } = await personOf(userId);
  await d1
    .prepare(
      `INSERT INTO study_sessions (owner_id, plan_id, host_id, host_name, course_id, lesson, step, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
       ON CONFLICT (owner_id, plan_id) DO UPDATE SET
         host_id = ?3, host_name = ?4, course_id = ?5, lesson = ?6, step = ?7, updated_at = ?8
       WHERE host_id = ?3 OR host_id = '' OR updated_at < ?9`,
    )
    .bind(
      t.ownerId,
      t.planId,
      userId,
      name,
      course,
      lesson,
      step,
      now,
      now - LEASE_MS,
    )
    .run();
  const row = await readSession(t.ownerId, t.planId);
  if (!row || row.host_id !== userId)
    throw new StudyError(409, "Someone else is leading right now.");
  return { session: view(row, userId, now) };
}
