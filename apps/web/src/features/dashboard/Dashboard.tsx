import { useEffect, useState } from "react";
import { getStatus } from "../../lib/api";
import type { Status } from "../../lib/api";
import { MCP_URL } from "../../lib/auth";
import { mcpName } from "../../config/site";
import CopyBox from "../../components/CopyBox";
import ConnectDetails from "./ConnectDetails";
import ConnectChat from "./ConnectChat";
import { isChatCategory } from "../../lib/learnWith";
import { DashboardSkeleton } from "../../components/Skeleton";
import AppTabs from "./AppTabs";
import { connectText } from "./connectSnippets";
import type { Tab } from "./connectSnippets";
import Home from "./Home";
import Account from "./Account";
import GroupStudy from "../study/GroupStudy";

type Section = "home" | "study" | "connect" | "account";

// Small outline icons for the bottom bar (24x24, drawn with strokes so they follow the text colour).
const ICONS: Record<Section, string> = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  study:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14a7 7 0 0 1 4 6",
  connect: "M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0zM12 16v5",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
};
const SECTIONS: { id: Section; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "study", label: "Group study" },
  { id: "connect", label: "Connect" },
  { id: "account", label: "Account" },
];

// #all (the old course list) and #mine (the old "My learning" tab) are old addresses: both open Home now.
const sectionFromHash = (hash: string): Section | null =>
  hash === "#home" || hash === "#all" || hash === "#mine"
    ? "home"
    : hash === "#study" || hash === "#connect" || hash === "#account"
      ? (hash.slice(1) as Section)
      : null;

export default function Dashboard() {
  const [status, setStatus] = useState<Status | null>(null);
  const [tab, setTab] = useState<Tab>("claude-code");
  // Which part of the dashboard is open. The bar sits at the bottom on a phone, where a thumb reaches it.
  // Nothing chosen yet: open Home.
  const [chosen, setChosen] = useState<Section | null>(() =>
    sectionFromHash(window.location.hash),
  );
  // Picking a section also writes it to the address (#study, #connect...), so a reload opens the same section.
  const choose = (id: Section) => {
    setChosen(id);
    try {
      window.history.replaceState(null, "", `#${id}`);
    } catch {
      /* ignore: the section still changes on screen */
    }
  };
  useEffect(() => {
    const onHash = () => {
      const next = sectionFromHash(window.location.hash);
      if (next) setChosen(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const [error, setError] = useState<string | null>(null);
  // Which category the Connect page is showing. A lesson page links here with ?for=<category>.
  const [connectFor, setConnectFor] = useState(
    () => new URLSearchParams(window.location.search).get("for") ?? "developer",
  );

  useEffect(() => {
    getStatus()
      .then(setStatus)
      .catch((e: Error) => setError(e.message));
  }, []);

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
  const section: Section = chosen ?? "home";
  const category = isChatCategory(connectFor) ? connectFor : "developer";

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

      {section === "home" && <Home status={status} />}

      {section === "study" && <GroupStudy courses={status.courses} />}

      {section === "connect" && (
        <>
          <h1>Connect</h1>
          <div className="dash-main-full">
            <div
              className="tabs connect-cats"
              role="tablist"
              aria-label="Course category"
            >
              {status.categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={category === c.id}
                  className={category === c.id ? "on" : ""}
                  onClick={() => setConnectFor(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <section className={`card ${locked}`}>
              <h2>Connect your AI app</h2>
              <ConnectChat key={category} category={category} />
              {!isChatCategory(category) && (
                <details>
                  <summary>Use a coding app instead</summary>
                  <p>
                    One address covers all your AI Engineer courses. There is no
                    key to copy: your AI app opens a sign-in window, you log in
                    with this same account and click <strong>Allow</strong>.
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
                      In VS Code, save this as <code>.vscode/mcp.json</code> (or
                      run <strong>MCP: Add Server</strong>). Click{" "}
                      <strong>Start</strong> above the server, then sign in when
                      the browser window opens. Use it in Copilot Chat, Agent
                      mode.
                    </p>
                  )}
                  {tab === "codex" && (
                    <p className="muted small">
                      Add this to <code>~/.codex/config.toml</code>, then run{" "}
                      <code>codex mcp login {mcpName(MCP_URL)}</code>. A browser
                      window opens.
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
                      <strong>MCP Servers → Manage → View raw config</strong>,
                      and add this. Then sign in when asked.
                    </p>
                  )}
                  <ConnectDetails
                    origin={window.location.origin}
                    mcpUrl={MCP_URL}
                  />
                </details>
              )}
            </section>
          </div>
        </>
      )}

      {section === "account" && (
        <Account
          status={status}
          onRefresh={() => getStatus().then(setStatus)}
        />
      )}
    </main>
  );
}
