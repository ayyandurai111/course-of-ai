import { useEffect, useState } from "react";
import {
  enroll as enrollInCourse,
  getStatus,
  joinNames,
  lessonName,
} from "../../lib/api";
import type { CourseStatus, Status } from "../../lib/api";
import { MCP_URL } from "../../lib/auth";
import { expiredLine } from "../../lib/access";
import { MCP_NAME } from "../../config/site";
import CopyBox from "../../components/CopyBox";
import ConnectDetails from "./ConnectDetails";
import { DashboardSkeleton } from "../../components/Skeleton";
import CourseCard from "../../components/CourseCard";
import AppTabs from "./AppTabs";
import { connectText } from "./connectSnippets";
import type { Tab } from "./connectSnippets";
import Icon from "../../components/Icon";

const isStarted = (c: CourseStatus) => c.doneCount > 0 || c.resume !== null;
const isFinished = (c: CourseStatus) => c.total > 0 && c.doneCount >= c.total;
// In progress first, then courses not started yet, finished courses last. The server order is kept inside each group.
const rank = (c: CourseStatus) => (isFinished(c) ? 2 : isStarted(c) ? 0 : 1);

type Section = "all" | "mine" | "connect" | "account";

// Small outline icons for the bottom bar (24x24, drawn with strokes so they follow the text colour).
const ICONS: Record<Section, string> = {
  all: "M5 4h5a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5zM19 4h-5a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5z",
  mine: "M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z",
  connect: "M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0zM12 16v5",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
};
const SECTIONS: { id: Section; label: string }[] = [
  { id: "all", label: "All courses" },
  { id: "mine", label: "My courses" },
  { id: "connect", label: "Connect" },
  { id: "account", label: "Account" },
];

const sectionFromHash = (hash: string): Section | null =>
  hash === "#mine" ||
  hash === "#all" ||
  hash === "#connect" ||
  hash === "#account"
    ? (hash.slice(1) as Section)
    : null;

export default function Dashboard() {
  const [status, setStatus] = useState<Status | null>(null);
  const [tab, setTab] = useState<Tab>("claude-code");
  // Which part of the dashboard is open. The bar sits at the bottom on a phone, where a thumb reaches it.
  // Nothing chosen yet: open My courses if the learner has any, otherwise the full list.
  const [chosen, setChosen] = useState<Section | null>(() =>
    sectionFromHash(window.location.hash),
  );
  // Picking a section also writes it to the address (#mine, #connect...), so a reload opens the same section.
  const choose = (id: Section) => {
    setChosen(id);
    try {
      window.history.replaceState(null, "", `#${id}`);
    } catch {
      /* ignore: the section still changes on screen */
    }
  };
  const [busy, setBusy] = useState<string | null>(null); // which action is running
  useEffect(() => {
    const onHash = () => {
      const next = sectionFromHash(window.location.hash);
      if (next) setChosen(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStatus()
      .then(setStatus)
      .catch((e: Error) => setError(e.message));
  }, []);

  async function run(name: string, action: () => Promise<void>) {
    setBusy(name);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const enroll = (courseId: string) =>
    run(courseId, async () => {
      setStatus(await enrollInCourse(courseId));
      choose("mine"); // show the course where it now lives
    });

  if (!status) {
    if (error)
      return (
        <main className="center">
          <p className="error">{error}</p>
        </main>
      );
    return <DashboardSkeleton />;
  }

  // The free trial (the first two lessons of every course) needs the connection too, so it is never locked.
  const locked = "";
  const mine = status.courses
    .filter((c) => c.enrolled)
    .map((c, i) => ({ c, i }))
    .sort((a, b) => rank(a.c) - rank(b.c) || a.i - b.i)
    .map((x) => x.c);
  // Courses the learner joined for free (pressed "Free enroll") or has started trying, but not bought: shown with
  // a "Free trial" ribbon and a way to unlock the rest.
  const trials = status.courses.filter(
    (c) => !c.enrolled && !c.expiredAt && (c.trialJoined || c.trialDone > 0),
  );
  // Courses the learner had, whose access period has ended. They can buy (renew) them again.
  const ended = status.courses.filter((c) => !c.enrolled && c.expiredAt);
  const multi = mine.length > 1;
  const section: Section =
    chosen ?? (mine.length || trials.length ? "mine" : "all");

  const lessonsDone = mine.reduce((n, c) => n + c.doneCount, 0);
  const lessonsTotal = mine.reduce((n, c) => n + c.total, 0);
  const overall = lessonsTotal
    ? Math.round((lessonsDone / lessonsTotal) * 100)
    : 0;
  const finished = mine.filter(isFinished).length;
  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;

  return (
    <main className="dash dash-wide">
      <nav className="bottom-tabs" aria-label="Dashboard sections">
        {SECTIONS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={section === t.id ? "on" : ""}
            aria-current={section === t.id ? "page" : undefined}
            onClick={() => choose(t.id)}
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              aria-hidden="true"
              focusable="false"
            >
              <path d={ICONS[t.id]} />
            </svg>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      {error && <p className="error">{error}</p>}

      {section === "all" && (
        <>
          <h1>All courses</h1>
          <p className="muted dash-sub">
            Every published course. Open one to read more or to enroll.
          </p>
          <section className="card">
            {status.courses.length === 0 && (
              <p className="muted">New courses are coming soon.</p>
            )}
            <div className="poster-grid">
              {status.courses.map((c) => (
                <CourseCard
                  key={c.id}
                  course={c}
                  poster
                  busy={busy === c.id}
                  onEnroll={() => enroll(c.id)}
                />
              ))}
            </div>
          </section>
        </>
      )}

      {section === "mine" && (
        <>
          <h1>My courses</h1>
          <p className="muted dash-sub">
            {mine.length
              ? `${overall}% overall · ${lessonsDone} of ${lessonsTotal} lessons done · ${finished} of ${plural(mine.length, "course", "courses")} finished`
              : "The courses you enroll in show up here."}
          </p>
          <div className="dash-main-full">
            <section className="card">
              {multi && (
                <p className="muted small order-note">
                  In progress first, finished last.
                </p>
              )}
              {trials.map((c) => {
                const complete = c.trialDone >= c.trialTotal;
                return (
                  <article key={c.id} className="course trial-card">
                    <span className="free-ribbon">Free trial</span>
                    <h3>{c.title}</h3>
                    <p className="muted small">
                      Free trial: {joinNames(c.trialLessons.map(lessonName))} (
                      {c.trialDone} of {c.trialTotal} done).
                    </p>
                    <p>
                      {complete
                        ? "You finished the free trial. Buy the course to unlock the rest. Your progress is kept."
                        : "Keep going with your AI teacher. Buy the course any time to unlock all of it."}
                    </p>
                    <a className="primary" href={`/courses/${c.id}`}>
                      <Icon name={complete ? "unlock" : "book"} />
                      {complete
                        ? "Unlock the full course"
                        : "See the full course"}
                    </a>
                  </article>
                );
              })}
              {ended.map((c) => (
                <article key={c.id} className="course trial-card expired-card">
                  <h3>{c.title}</h3>
                  <p className="access-line soon">
                    <Icon name="clock" />
                    {expiredLine(c.expiredAt as string)}
                  </p>
                  <p>
                    This course is turned off. Your progress is kept: renew to
                    carry on where you stopped.
                  </p>
                  <a className="primary" href={`/courses/${c.id}`}>
                    <Icon name="unlock" />
                    Renew access
                  </a>
                </article>
              ))}
              {mine.length === 0 &&
                trials.length === 0 &&
                ended.length === 0 && (
                  <>
                    <p className="muted">
                      You are not enrolled in a course yet. Pick one from All
                      courses. You can enroll in as many as you like.
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setChosen("all")}
                    >
                      <Icon name="book" />
                      Browse all courses
                    </button>
                  </>
                )}
              {mine.map((c) => (
                <CourseCard
                  key={c.id}
                  course={c}
                  busy={busy === c.id}
                  onEnroll={() => enroll(c.id)}
                  multi={multi}
                />
              ))}
            </section>
          </div>
        </>
      )}

      {section === "connect" && (
        <>
          <h1>Connect</h1>
          <div className="dash-main-full">
            <section className={`card ${locked}`}>
              <h2>Connect your AI app</h2>
              <p>
                One address covers all your courses. There is no key to copy:
                your AI app opens a sign-in window, you log in with this same
                account and click <strong>Allow</strong>.
              </p>
              <CopyBox text={MCP_URL} />
              <AppTabs tab={tab} onChange={setTab} />
              <CopyBox text={connectText(tab, MCP_URL)} />
              {tab === "claude-code" && (
                <p className="muted small">
                  Run the command, then type <code>/mcp</code> inside Claude
                  Code and choose <strong>Authenticate</strong>. A browser
                  window opens.
                </p>
              )}
              {tab === "copilot" && (
                <p className="muted small">
                  In VS Code, save this as <code>.vscode/mcp.json</code> (or run{" "}
                  <strong>MCP: Add Server</strong>). Click{" "}
                  <strong>Start</strong> above the server, then sign in when the
                  browser window opens. Use it in Copilot Chat, Agent mode.
                </p>
              )}
              {tab === "codex" && (
                <p className="muted small">
                  Add this to <code>~/.codex/config.toml</code>, then run{" "}
                  <code>codex mcp login {MCP_NAME}</code>. A browser window
                  opens.
                </p>
              )}
              {tab === "cursor" && (
                <p className="muted small">
                  Add this to <code>~/.cursor/mcp.json</code> (or{" "}
                  <strong>Settings → MCP</strong>), then click{" "}
                  <strong>Connect</strong>. A browser window opens.
                </p>
              )}
              {tab === "antigravity" && (
                <p className="muted small">
                  In Antigravity, open the agent panel, choose{" "}
                  <strong>MCP Servers → Manage → View raw config</strong>, and
                  add this. Then sign in when asked.
                </p>
              )}
              <ConnectDetails
                origin={window.location.origin}
                mcpUrl={MCP_URL}
              />
            </section>
          </div>
        </>
      )}

      {section === "account" && (
        <>
          <h1>Account</h1>
          <section className="card account-links">
            <a className="account-row" href="/purchases">
              Purchases
            </a>
            {status.isAdmin && (
              <a className="account-row admin-link" href="/admin">
                Admin: see how learners are doing →
              </a>
            )}
            <p className="muted small">
              Sign out from the profile menu at the top right.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
