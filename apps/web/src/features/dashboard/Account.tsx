// The Account section of the dashboard: who you are, your plan and team, the AI apps you allowed, and where you are
// signed in. Everything that matters is decided on the server (see server/profile.ts and Better Auth's own session
// list); this page only asks and shows.
import { useCallback, useEffect, useState } from "react";
import {
  deleteMyAccount,
  getProfile,
  listConnectedApps,
  revokeConnectedApp,
} from "../../lib/api";
import type {
  ConnectedApp,
  MySubscription,
  Profile,
  Status,
} from "../../lib/api";
import {
  authClient,
  MCP_URL,
  mcpUrlFor,
  signOut,
  useSession,
} from "../../lib/auth";
import { clearAdminHint } from "../../lib/adminHint";
import { timeLeft } from "../../lib/access";
import { describeDevice } from "../../lib/device";
import { googleProfile } from "../auth/ProfileBadge";
import CopyBox from "../../components/CopyBox";
import Icon from "../../components/Icon";
import TeamSeats from "./TeamSeats";

const day = (iso: string | Date | null | undefined) => {
  const t = iso ? new Date(iso) : null;
  return t && Number.isFinite(t.getTime())
    ? t.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Unknown";
};
const dayTime = (iso: string | Date | null | undefined) => {
  const t = iso ? new Date(iso) : null;
  return t && Number.isFinite(t.getTime())
    ? `${day(t)}, ${t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
    : "Unknown";
};

// ---- Profile ----------------------------------------------------------------------------------------------------

function ProfileCard() {
  const { data: session } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    getProfile()
      .then(setProfile)
      .catch(() => undefined); // the name and email still show; only the dates are missing
  }, []);
  if (!session) return null;
  const { name, email, picture } = googleProfile(session.user);
  return (
    <section className="acct-card" aria-labelledby="acct-profile-h">
      <h2 id="acct-profile-h">Profile</h2>
      <div className="acct-id">
        {picture && !broken ? (
          <img
            className="acct-photo"
            src={picture}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
          />
        ) : (
          <span className="acct-photo acct-initial" aria-hidden="true">
            {(name[0] ?? "?").toUpperCase()}
          </span>
        )}
        <div className="acct-id-text">
          <strong className="acct-name">{name}</strong>
          <span className="muted">{email}</span>
          {session.user.emailVerified && (
            <span className="acct-chip ok">
              <Icon name="check" /> Email verified
            </span>
          )}
        </div>
      </div>
      <dl className="acct-facts">
        <div>
          <dt>Sign-in</dt>
          <dd>
            {profile?.providers.includes("google") || !profile
              ? "Google"
              : profile.providers.join(", ")}
          </dd>
        </div>
        <div>
          <dt>Member since</dt>
          <dd>{profile ? day(profile.createdAt) : "…"}</dd>
        </div>
        <div>
          <dt>Last sign-in</dt>
          <dd>{profile ? dayTime(profile.lastSignInAt) : "…"}</dd>
        </div>
      </dl>
      <p className="muted small">
        Your name and picture come from your Google account. Change them there
        and they update here the next time you sign in.
      </p>
    </section>
  );
}

// ---- Plan, billing and team ---------------------------------------------------------------------------------------

function PlanCard({
  sub,
  onRefresh,
}: {
  sub: MySubscription;
  onRefresh: () => Promise<unknown>;
}) {
  const team = sub.seats > 1;
  return (
    <div className="acct-plan">
      <div className="acct-plan-head">
        <strong>{sub.planName}</strong>
        <span
          className={`acct-chip ${sub.expired ? "bad" : sub.daysLeft !== null && sub.daysLeft <= 30 ? "soon" : "ok"}`}
        >
          {sub.expired ? "Ended" : "Active"}
        </span>
      </div>
      <p className="muted small">
        {sub.sharedBy
          ? `Shared with you by ${sub.sharedBy}`
          : team
            ? `Team plan · ${sub.seats} accounts`
            : "Single plan"}
        {" · "}
        {sub.expired ? "ended on" : "valid until"} {day(sub.expiresAt)}
        {!sub.expired && sub.daysLeft !== null
          ? ` · ${timeLeft(sub.daysLeft)}`
          : ""}
      </p>
      <div className="actions left">
        {sub.expired && !sub.sharedBy && (
          <a
            className="primary"
            href={`/checkout/${encodeURIComponent(sub.planId)}`}
          >
            Renew this plan
          </a>
        )}
        {sub.expired && sub.sharedBy && (
          <span className="muted small">
            Ask {sub.sharedBy} to renew it, or see the plans.
          </span>
        )}
      </div>
      {!sub.sharedBy && team && !sub.expired && (
        <>
          <h3 className="acct-sub">Team members</h3>
          <p className="muted small">
            Add the Google email of each person. When they sign in with that
            email, this plan opens for them. They do not pay.
          </p>
          <TeamSeats sub={sub} onChanged={onRefresh} />
        </>
      )}
    </div>
  );
}

function PlanSection({
  status,
  onRefresh,
}: {
  status: Status;
  onRefresh: () => Promise<unknown>;
}) {
  return (
    <section className="acct-card" aria-labelledby="acct-plan-h">
      <h2 id="acct-plan-h">Plan and billing</h2>
      {status.isAdmin ? (
        <p className="muted">
          This is an admin account: every course is open and no plan is needed.
        </p>
      ) : status.subscriptions.length === 0 ? (
        <p className="muted">
          You have no plan yet. Lessons 1 and 2 of every course are free.
        </p>
      ) : (
        status.subscriptions.map((x) => (
          <PlanCard
            key={`${x.planId}:${x.sharedBy ?? ""}`}
            sub={x}
            onRefresh={onRefresh}
          />
        ))
      )}
    </section>
  );
}

// ---- AI apps you allowed ------------------------------------------------------------------------------------------

function AppsSection() {
  const [apps, setApps] = useState<ConnectedApp[] | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(
    () =>
      listConnectedApps()
        .then((r) => setApps(r.apps))
        .catch((e: Error) => setProblem(e.message)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function revoke(clientId: string) {
    setBusy(true);
    setProblem(null);
    try {
      await revokeConnectedApp(clientId);
      setAsking(null);
      await load();
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="acct-card" aria-labelledby="acct-apps-h">
      <h2 id="acct-apps-h">Connected AI apps</h2>
      <p className="muted small">
        These apps can teach you your courses through your account. Remove one
        and it must ask for your permission again.
      </p>
      {apps === null ? (
        !problem && <p className="muted">Loading…</p>
      ) : apps.length === 0 ? (
        <p className="muted">
          No AI app is connected yet. Open <a href="#connect">Connect</a> to add
          one.
        </p>
      ) : (
        <ul className="acct-list">
          {apps.map((a) => (
            <li key={a.clientId}>
              <div>
                <strong>{a.name}</strong>
                <span className="muted small">
                  Allowed on {day(a.connectedAt)}
                  {a.scopes.length ? ` · ${a.scopes.join(", ")}` : ""}
                </span>
              </div>
              {asking === a.clientId ? (
                <span className="acct-confirm">
                  <button
                    type="button"
                    className="small-btn"
                    disabled={busy}
                    onClick={() => revoke(a.clientId)}
                  >
                    Yes, remove
                  </button>
                  <button
                    type="button"
                    className="small-btn"
                    disabled={busy}
                    onClick={() => setAsking(null)}
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="small-btn"
                  onClick={() => setAsking(a.clientId)}
                >
                  Remove access
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {problem && (
        <p className="error small" role="alert">
          {problem}
        </p>
      )}
      {apps && apps.length > 0 && (
        <p className="muted small">
          An app you remove can keep working for up to 30 minutes, until its
          current sign-in runs out.
        </p>
      )}
      <p className="muted small">AI Engineer courses, MCP address:</p>
      <CopyBox text={MCP_URL} />
      <p className="muted small">
        Office Work courses, address for ChatGPT or Claude (add it as a custom
        connector):
      </p>
      <CopyBox text={mcpUrlFor("professional")} />
      <p className="muted small">
        ML &amp; DL Engineer courses (machine learning, deep learning), address
        for ChatGPT or Claude (add it as a custom connector):
      </p>
      <CopyBox text={mcpUrlFor("ml-dl-engineer")} />
    </section>
  );
}

// ---- Security: where you are signed in -----------------------------------------------------------------------------

type DeviceRow = {
  id: string;
  token: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

async function signOutHere() {
  await signOut();
  clearAdminHint();
  window.history.replaceState(null, "", "/");
}

function SecuritySection() {
  const { data: session } = useSession();
  const currentId = session?.session.id ?? "";
  const [rows, setRows] = useState<DeviceRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await authClient.listSessions();
      if (r.error || !r.data) throw new Error("load");
      setRows(r.data as unknown as DeviceRow[]);
    } catch {
      setProblem("Could not load your devices. Please try again.");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function run(fn: () => Promise<{ error?: unknown } | unknown>) {
    setBusy(true);
    setProblem(null);
    try {
      const r = (await fn()) as { error?: unknown } | undefined;
      if (r?.error) throw new Error("failed");
      await load();
    } catch {
      setProblem("That did not work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const sorted = [...(rows ?? [])].sort(
    (a, b) =>
      Number(b.id === currentId) - Number(a.id === currentId) ||
      +new Date(b.updatedAt) - +new Date(a.updatedAt),
  );
  const others = sorted.filter((r) => r.id !== currentId).length;

  return (
    <section className="acct-card" aria-labelledby="acct-sec-h">
      <h2 id="acct-sec-h">Security</h2>
      <p className="muted small">
        The devices where you are signed in. If you do not know one, sign it
        out.
      </p>
      {rows === null ? (
        !problem && <p className="muted">Loading…</p>
      ) : (
        <ul className="acct-list">
          {sorted.map((r) => {
            const here = r.id === currentId;
            return (
              <li key={r.id}>
                <div>
                  <strong>
                    {describeDevice(r.userAgent)}
                    {here && <span className="acct-chip ok">This device</span>}
                  </strong>
                  <span className="muted small">
                    {r.ipAddress ? `${r.ipAddress} · ` : ""}
                    {here ? "Active now" : `Last used ${dayTime(r.updatedAt)}`}
                  </span>
                </div>
                {!here && (
                  <button
                    type="button"
                    className="small-btn"
                    disabled={busy}
                    onClick={() =>
                      run(() => authClient.revokeSession({ token: r.token }))
                    }
                  >
                    Sign out
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {problem && (
        <p className="error small" role="alert">
          {problem}
        </p>
      )}
      <div className="actions left">
        {others > 0 && (
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => run(() => authClient.revokeOtherSessions())}
          >
            Sign out all other devices
          </button>
        )}
        <button type="button" className="secondary" onClick={signOutHere}>
          Sign out of this device
        </button>
      </div>
    </section>
  );
}

// ---- Delete account ------------------------------------------------------------------------------------------------

function DeleteSection({ status }: { status: Status }) {
  const { data: session } = useSession();
  const email = session?.user.email ?? "";
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // A plan the learner paid for and that is still running: it ends with the account, and a team loses it too.
  const livePlans = status.subscriptions.filter(
    (x) => !x.expired && !x.sharedBy,
  );
  const teamPlans = livePlans.filter((x) => x.seats > 1);
  const matches =
    email !== "" && typed.trim().toLowerCase() === email.toLowerCase();

  function close() {
    setOpen(false);
    setTyped("");
    setProblem(null);
  }

  async function remove() {
    if (!matches || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await deleteMyAccount(typed.trim());
      setDone(true);
      // The sessions are already gone on the server; this only clears the browser's cookie and the admin hint.
      try {
        await signOut();
      } catch {
        /* the cookie no longer matches any session, so there is nothing left to sign out of */
      }
      clearAdminHint();
      window.setTimeout(() => window.location.replace("/"), 1500);
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <section className="acct-card acct-danger" aria-labelledby="acct-del-h">
      <h2 id="acct-del-h">Delete account</h2>
      {done ? (
        <p className="notice ok" role="status">
          Your account was deleted. Taking you to the home page…
        </p>
      ) : !open ? (
        <>
          <p className="muted small">
            Permanently delete your account and learning data. This cannot be
            undone.
          </p>
          <div className="actions left">
            <button
              type="button"
              className="secondary acct-del-open"
              onClick={() => setOpen(true)}
            >
              Delete my account…
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            <strong>This is permanent.</strong> If you delete your account:
          </p>
          <ul className="acct-del-list">
            <li>
              Your progress, goals, saved places and connected AI apps are
              erased, and every device is signed out.
            </li>
            <li>
              Your course access ends. If you sign in with Google again later,
              you start as a new learner.
            </li>
            <li>
              Payment records are kept, as the law requires for receipts and
              tax, but they are no longer linked to a profile. Deleting does not
              refund a plan.
            </li>
            <li>Your Google account itself is not touched.</li>
          </ul>
          {livePlans.length > 0 && (
            <p className="notice err" role="alert">
              You still have an active plan (
              {livePlans.map((x) => x.planName).join(", ")}). It ends now
              {teamPlans.length > 0
                ? ", and the people on your team lose access too"
                : ""}
              , with no refund.
            </p>
          )}
          <label className="acct-del-label" htmlFor="acct-del-email">
            To confirm, type your email address: <strong>{email}</strong>
          </label>
          <input
            id="acct-del-email"
            className="acct-del-input"
            type="email"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={typed}
            disabled={busy}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void remove();
            }}
          />
          {problem && (
            <p className="error small" role="alert">
              {problem}
            </p>
          )}
          <div className="actions left">
            <button
              type="button"
              className="danger"
              disabled={!matches || busy}
              onClick={remove}
            >
              {busy ? "Deleting…" : "Delete my account forever"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={close}
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </section>
  );
}

// ---- The page -----------------------------------------------------------------------------------------------------

export default function Account({
  status,
  onRefresh,
}: {
  status: Status;
  onRefresh: () => Promise<unknown>;
}) {
  return (
    <>
      <h1>Account</h1>
      <p className="muted dash-sub">
        Your profile, plan, team and the places you are signed in.
      </p>
      <div className="acct-grid">
        <ProfileCard />
        <PlanSection status={status} onRefresh={onRefresh} />
        <AppsSection />
        <SecuritySection />
        {status.isAdmin && (
          <section className="acct-card">
            <a className="account-row admin-link" href="/admin">
              Admin: see how learners are doing →
            </a>
          </section>
        )}
        <DeleteSection status={status} />
      </div>
    </>
  );
}
