// Group study video call, signalling only. The video and sound never touch this server: each browser sends them
// straight to the others (WebRTC). This file carries the short setup messages (offer, answer, network candidates)
// between the people of ONE team plan, through D1, so no other service, account or key is needed.
//
//   rtc_join    { plan, by?, peer, name }              enter the call; answers who else is in it
//   rtc_poll    { plan, by?, peer, after }             heartbeat; who is in the call, plus messages for me after id `after`
//   rtc_signal  { plan, by?, peer, to, kind, payload } send a message to one other peer
//   rtc_leave   { plan, by?, peer }                    leave the call
//
// Every call re-checks that the caller is on the team (same rule as the room), and a peer id only works for the
// account that joined with it. Rooms hold at most MAX_PEERS people: every extra person adds a stream to each other.
import { AuthThrottled, authenticate } from "./auth.ts";
import { type Env, getEnv, setEnv } from "./env.ts";
import { jsonResponse, readBodyLimited } from "./http.ts";
import { tooMany } from "./ratelimit.ts";
import { personOf } from "./meetings.ts";
import { teamOf, LEASE_MS } from "./study.ts";
import { StudyError, safeImage } from "./studyCommon.ts";

export { safeImage };

export const MAX_PEERS = 6;
export const PEER_LEASE_MS = 30_000;
const MAX_BODY = 16_000;
const MAX_PENDING = 200; // messages waiting for one peer
const PEER = /^[a-f0-9]{8,32}$/;

type Team = Awaited<ReturnType<typeof teamOf>>;

// A team check costs several queries and the page polls every few seconds, so a positive answer is remembered
// for a few seconds. Removing someone from a team therefore takes effect within TEAM_TTL_MS.
const TEAM_TTL_MS = 15_000;
const teams = new Map<string, { team: Team; until: number }>();
export const clearRtcCache = () => teams.clear();
async function team(userId: string, body: Record<string, unknown>) {
  const key = `${userId}|${String(body.plan)}|${String(body.by ?? "")}`;
  const now = Date.now();
  const hit = teams.get(key);
  if (hit && hit.until > now) return hit.team;
  const t = await teamOf(userId, body);
  if (teams.size > 500) teams.clear();
  teams.set(key, { team: t, until: now + TEAM_TTL_MS });
  return t;
}

const peerOf = (body: Record<string, unknown>) => {
  const p = typeof body.peer === "string" ? body.peer : "";
  if (!PEER.test(p)) throw new StudyError(400, "Invalid peer.");
  return p;
};

// `lead` (1 or 0) says who is leading the lesson, so a page can tell whose text selection to show.
type PeerRow = { peer: string; name: string; image: string; lead: number };
async function others(t: Team, me: string, now: number) {
  const { results } = await getEnv()
    .DB.prepare(
      `SELECT p.peer, p.name, p.image,
         EXISTS (SELECT 1 FROM study_sessions s WHERE s.owner_id = p.owner_id AND s.plan_id = p.plan_id
                 AND s.host_id = p.user_id AND s.updated_at > ?5) AS lead
       FROM study_peers p
       WHERE p.owner_id = ?1 AND p.plan_id = ?2 AND p.peer <> ?3 AND p.seen_at > ?4 ORDER BY p.seen_at, p.peer`,
    )
    .bind(t.ownerId, t.planId, me, now - PEER_LEASE_MS, now - LEASE_MS)
    .all<PeerRow>();
  return results ?? [];
}

// The peer row of this account, or an error telling the page to join again.
async function mine(t: Team, userId: string, peer: string) {
  const row = await getEnv()
    .DB.prepare(
      "SELECT user_id FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2 AND peer = ?3",
    )
    .bind(t.ownerId, t.planId, peer)
    .first<{ user_id: string }>();
  if (!row || row.user_id !== userId)
    throw new StudyError(404, "Join the call again.");
}

export async function rtcJoin(userId: string, body: Record<string, unknown>) {
  const t = await team(userId, body);
  const peer = peerOf(body);
  // The name others see comes from the Google account, never from the request: nobody can pose as someone else.
  const { name } = await personOf(userId);
  const d1 = getEnv().DB;
  const now = Date.now();
  const scope = [t.ownerId, t.planId] as const;
  const me = await d1
    .prepare("SELECT image FROM users WHERE id = ?1")
    .bind(userId)
    .first<{ image: string | null }>();
  const image = safeImage(me?.image);
  // Forget people who went quiet, and any other tab of this same account (one person, one seat).
  await d1.batch([
    d1
      .prepare(
        `DELETE FROM study_signals WHERE owner_id = ?1 AND plan_id = ?2
         AND (to_peer IN (SELECT peer FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2 AND (seen_at <= ?3 OR (user_id = ?4 AND peer <> ?5)))
           OR from_peer IN (SELECT peer FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2 AND (seen_at <= ?3 OR (user_id = ?4 AND peer <> ?5))))`,
      )
      .bind(...scope, now - PEER_LEASE_MS, userId, peer),
    d1
      .prepare(
        `DELETE FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2
         AND (seen_at <= ?3 OR (user_id = ?4 AND peer <> ?5))`,
      )
      .bind(...scope, now - PEER_LEASE_MS, userId, peer),
  ]);
  // Take a seat only if there is room: counted and inserted in one statement.
  await d1
    .prepare(
      `INSERT INTO study_peers (owner_id, plan_id, peer, user_id, name, seen_at, image)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?8
       WHERE (SELECT COUNT(*) FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2 AND peer <> ?3) < ?7
       ON CONFLICT (owner_id, plan_id, peer) DO UPDATE SET name = ?5, seen_at = ?6, image = ?8 WHERE user_id = ?4`,
    )
    .bind(...scope, peer, userId, name, now, MAX_PEERS, image)
    .run();
  try {
    await mine(t, userId, peer);
  } catch {
    throw new StudyError(
      409,
      `The call is full (${MAX_PEERS} people). Try again when someone leaves.`,
    );
  }
  return { peers: await others(t, peer, now), max: MAX_PEERS, image };
}

type SignalRow = {
  id: number;
  from_peer: string;
  kind: string;
  payload: string;
};
export async function rtcPoll(userId: string, body: Record<string, unknown>) {
  const t = await team(userId, body);
  const peer = peerOf(body);
  const after = Number.isInteger(body.after) ? Number(body.after) : 0;
  const d1 = getEnv().DB;
  const now = Date.now();
  await mine(t, userId, peer);
  await d1.batch([
    d1
      .prepare(
        "UPDATE study_peers SET seen_at = ?4 WHERE owner_id = ?1 AND plan_id = ?2 AND peer = ?3",
      )
      .bind(t.ownerId, t.planId, peer, now),
    d1
      .prepare(
        "DELETE FROM study_signals WHERE owner_id = ?1 AND plan_id = ?2 AND to_peer = ?3 AND id <= ?4",
      )
      .bind(t.ownerId, t.planId, peer, after),
  ]);
  const list = await d1
    .prepare(
      `SELECT id, from_peer, kind, payload FROM study_signals
       WHERE owner_id = ?1 AND plan_id = ?2 AND to_peer = ?3 AND id > ?4 ORDER BY id LIMIT 50`,
    )
    .bind(t.ownerId, t.planId, peer, after)
    .all<SignalRow>();
  return {
    peers: await others(t, peer, now),
    signals: (list.results ?? []).map((s) => ({
      id: s.id,
      from: s.from_peer,
      kind: s.kind,
      payload: s.payload,
    })),
  };
}

export async function rtcSignal(userId: string, body: Record<string, unknown>) {
  const t = await team(userId, body);
  const peer = peerOf(body);
  const to = typeof body.to === "string" && PEER.test(body.to) ? body.to : "";
  const kind = body.kind;
  const payload = body.payload;
  if (
    !to ||
    to === peer ||
    (kind !== "offer" && kind !== "answer" && kind !== "ice") ||
    typeof payload !== "string" ||
    payload.length === 0 ||
    payload.length > 12_000
  )
    throw new StudyError(400, "Invalid message.");
  await mine(t, userId, peer);
  const d1 = getEnv().DB;
  const now = Date.now();
  // Only to someone who is in this team's call now, and never past MAX_PENDING unread messages.
  await d1
    .prepare(
      `INSERT INTO study_signals (owner_id, plan_id, from_peer, to_peer, kind, payload, created_at)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
       WHERE EXISTS (SELECT 1 FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2 AND peer = ?4 AND seen_at > ?8)
         AND (SELECT COUNT(*) FROM study_signals WHERE owner_id = ?1 AND plan_id = ?2 AND to_peer = ?4) < ?9`,
    )
    .bind(
      t.ownerId,
      t.planId,
      peer,
      to,
      kind,
      payload,
      now,
      now - PEER_LEASE_MS,
      MAX_PENDING,
    )
    .run();
  return { ok: true };
}

export async function rtcLeave(userId: string, body: Record<string, unknown>) {
  const t = await team(userId, body);
  const peer = peerOf(body);
  const d1 = getEnv().DB;
  await d1.batch([
    d1
      .prepare(
        "DELETE FROM study_signals WHERE owner_id = ?1 AND plan_id = ?2 AND (to_peer = ?3 OR from_peer = ?3)",
      )
      .bind(t.ownerId, t.planId, peer),
    d1
      .prepare(
        "DELETE FROM study_peers WHERE owner_id = ?1 AND plan_id = ?2 AND peer = ?3 AND user_id = ?4",
      )
      .bind(t.ownerId, t.planId, peer, userId),
  ]);
  return { ok: true };
}

// POST /api/study-rtc
export async function handleRtc(req: Request, env: Env): Promise<Response> {
  setEnv(env);
  const json = (b: unknown, status = 200) => jsonResponse(b, status);
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  try {
    const user = await authenticate(req, { door: "site" });
    if (!user) return json({ error: "Please log in again." }, 401);
    if (tooMany(`rtc:${user.id}`, 600))
      return json({ error: "Too many requests. Please wait a minute." }, 429);
    const raw = await readBodyLimited(req, MAX_BODY);
    if (raw === null) return json({ error: "Request too large." }, 413);
    let body: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
        body = parsed;
    } catch {
      /* an empty or broken body is treated as no action */
    }
    switch (body.action) {
      case "rtc_join":
        return json(await rtcJoin(user.id, body));
      case "rtc_poll":
        return json(await rtcPoll(user.id, body));
      case "rtc_signal":
        return json(await rtcSignal(user.id, body));
      case "rtc_leave":
        return json(await rtcLeave(user.id, body));
      default:
        return json({ error: "Unknown action." }, 400);
    }
  } catch (e) {
    if (e instanceof StudyError) return json({ error: e.message }, e.status);
    if (e instanceof AuthThrottled)
      return json({ error: "Too many requests. Please wait a minute." }, 429);
    console.error("study-rtc failed", e);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
