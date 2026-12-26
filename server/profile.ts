// The Account page: when the learner joined, which AI apps may use their account, and taking that permission back.
// Sessions ("devices") are not here: Better Auth already offers them to the signed-in browser (list-sessions, revoke).
import { getEnv } from "./env.ts";

export class ProfileError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Plain text only: an app names itself when it registers, so its name is never trusted as markup or as long text.
const plain = (raw: unknown, max: number) =>
  String(raw ?? "")
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

// Better Auth stores dates as text (ISO). Anything else is shown as "unknown", never guessed.
const isoOrNull = (raw: unknown): string | null => {
  const t = typeof raw === "number" ? raw : Date.parse(String(raw ?? ""));
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

// { createdAt, lastSignInAt, providers }  Facts about the caller's own account. Name, email and picture come from
// the Google sign-in, which the page already has.
export async function myProfile(userId: string) {
  const d1 = getEnv().DB;
  const row = await d1
    .prepare("SELECT created_at, last_sign_in_at FROM users WHERE id = ?1")
    .bind(userId)
    .first<{ created_at: string | null; last_sign_in_at: string | null }>();
  const { results } = await d1
    .prepare("SELECT providerId FROM account WHERE userId = ?1 LIMIT 10")
    .bind(userId)
    .all<{ providerId: string }>();
  return {
    createdAt: isoOrNull(row?.created_at),
    lastSignInAt: isoOrNull(row?.last_sign_in_at),
    providers: [...new Set((results ?? []).map((r) => String(r.providerId)))],
  };
}

type ConsentRow = {
  clientId: string;
  name: string | null;
  scopes: string | null;
  createdAt: string | null;
};

// The AI apps (Claude Code, Cursor...) this learner clicked "Allow" for. One line per app.
export async function listApps(userId: string) {
  const { results } = await getEnv()
    .DB.prepare(
      `SELECT c.clientId AS clientId, o.name AS name, c.scopes AS scopes, c.createdAt AS createdAt
       FROM oauthConsent c LEFT JOIN oauthClient o ON o.clientId = c.clientId
       WHERE c.userId = ?1 ORDER BY c.createdAt DESC LIMIT 100`,
    )
    .bind(userId)
    .all<ConsentRow>();
  const seen = new Set<string>();
  const apps: {
    clientId: string;
    name: string;
    scopes: string[];
    connectedAt: string | null;
  }[] = [];
  for (const r of results ?? []) {
    const clientId = String(r.clientId);
    if (seen.has(clientId)) continue;
    seen.add(clientId);
    apps.push({
      clientId,
      name: plain(r.name, 60) || "AI app",
      scopes: String(r.scopes ?? "")
        .split(/[\s,]+/)
        .map((s) => plain(s, 30))
        .filter(Boolean)
        .slice(0, 10),
      connectedAt: isoOrNull(r.createdAt),
    });
  }
  return { apps: apps.slice(0, 50) };
}

// body: { clientId }  Take back the permission: the app's refresh tokens and tokens are deleted, and "Allow" is asked
// again the next time it connects. Only this learner's own rows are touched. An access token already handed out
// lasts at most ACCESS_TOKEN_SECONDS (30 minutes) more, and the enrollment is checked on every MCP call anyway.
export async function revokeApp(userId: string, body: Record<string, unknown>) {
  const clientId = typeof body.clientId === "string" ? body.clientId : "";
  if (!clientId || clientId.length > 200)
    throw new ProfileError(400, "That app was not found.");
  const d1 = getEnv().DB;
  const owned = await d1
    .prepare(
      "SELECT 1 AS yes FROM oauthConsent WHERE userId = ?1 AND clientId = ?2 LIMIT 1",
    )
    .bind(userId, clientId)
    .first();
  if (!owned) throw new ProfileError(404, "That app was not found.");
  await d1.batch([
    d1
      .prepare(
        "DELETE FROM oauthAccessToken WHERE userId = ?1 AND clientId = ?2",
      )
      .bind(userId, clientId),
    d1
      .prepare(
        "DELETE FROM oauthRefreshToken WHERE userId = ?1 AND clientId = ?2",
      )
      .bind(userId, clientId),
    d1
      .prepare("DELETE FROM oauthConsent WHERE userId = ?1 AND clientId = ?2")
      .bind(userId, clientId),
  ]);
  return { ok: true as const };
}

// body: { confirm }  Delete the learner's own account for good. `confirm` must be the account's email address, typed
// by the learner, so a stray click (or a stolen, still-signed-in browser) cannot do it by accident.
//
// What goes: the user row, and with it (ON DELETE CASCADE) sessions, the Google link, AI-app consents and tokens,
// enrollments, subscriptions (and the team members listed under them), progress, lesson state, goals and trial
// joins. The tables with no foreign key to `users` are cleaned here by hand: group study rooms, meetings, and the
// learner's email on other people's teams.
// What stays on purpose: `orders` (money records, no foreign key, see migration 0002) and `admin_audit`.
// Everything runs in ONE batch (one transaction), so a failure leaves the account whole, never half deleted.
export async function deleteAccount(
  user: { id: string; email?: string },
  body: Record<string, unknown>,
) {
  const email = (user.email ?? "").trim().toLowerCase();
  const typed = typeof body.confirm === "string" ? body.confirm.trim() : "";
  if (!email || typed.toLowerCase() !== email)
    throw new ProfileError(
      400,
      "Type your email address exactly as shown to delete your account.",
    );
  const d1 = getEnv().DB;
  const id = user.id;
  // Meetings this learner made or whose team plan they own. Their call and "follow the leader" rows use the
  // plan_id 'm-<meeting id>' in the study tables.
  const meetings =
    "SELECT id FROM meetings WHERE creator_id = ?1 OR owner_id = ?1";
  await d1.batch([
    // Calls: signals to or from any of the learner's call seats, then the seats, then the leader rows.
    d1
      .prepare(
        `DELETE FROM study_signals
         WHERE from_peer IN (SELECT peer FROM study_peers WHERE user_id = ?1)
            OR to_peer   IN (SELECT peer FROM study_peers WHERE user_id = ?1)
            OR owner_id = ?1
            OR plan_id IN (SELECT 'm-' || id FROM (${meetings}))`,
      )
      .bind(id),
    d1
      .prepare(
        `DELETE FROM study_peers
         WHERE user_id = ?1 OR owner_id = ?1
            OR plan_id IN (SELECT 'm-' || id FROM (${meetings}))`,
      )
      .bind(id),
    d1
      .prepare(
        `DELETE FROM study_sessions
         WHERE host_id = ?1 OR owner_id = ?1
            OR plan_id IN (SELECT 'm-' || id FROM (${meetings}))`,
      )
      .bind(id),
    // Meetings (their member rows go with them), then the learner's seat in other people's meetings.
    d1.prepare(`DELETE FROM meetings WHERE id IN (${meetings})`).bind(id),
    d1.prepare("DELETE FROM meeting_members WHERE user_id = ?1").bind(id),
    // The learner's address on other people's teams. This is not a "removal" by the owner, so it does not use up
    // one of the owner's seat changes.
    d1.prepare("DELETE FROM plan_members WHERE email = ?1").bind(email),
    // The user row: everything with a foreign key to it goes along.
    d1.prepare("DELETE FROM users WHERE id = ?1").bind(id),
  ]);
  return { ok: true as const };
}
