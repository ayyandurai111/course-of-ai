import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { getAdminOverview } from "../../lib/api";
import type { AdminOverview } from "../../lib/api";
import Activity from "./Activity";
import Courses from "./Courses";
import LearnerPanel from "./LearnerPanel";
import Learners from "./Learners";
import { ErrorBox, Loading } from "./Notice";
import Orders from "./Orders";
import Plans from "./Plans";
import Overview from "./Overview";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "learners", label: "Learners" },
  { id: "courses", label: "Courses" },
  { id: "plans", label: "Plans" },
  { id: "orders", label: "Orders" },
  { id: "activity", label: "Activity" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function Admin() {
  const [tab, setTab] = useState<TabId>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  // Goes up by one whenever an admin changes something, so every tab reloads its data.
  const [version, setVersion] = useState(0);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const load = useCallback(() => {
    setError(null);
    getAdminOverview()
      .then(setOverview)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load, version]);

  const changed = () => setVersion((v) => v + 1);

  // Arrow keys, Home and End move between the tabs (the pattern screen reader users expect).
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((t) => t.id === tab);
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % TABS.length
        : e.key === "ArrowLeft"
          ? (i + TABS.length - 1) % TABS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? TABS.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    refs.current[TABS[next].id]?.focus();
  }

  return (
    <main className="admin">
      <p>
        <a href="/">← Your courses</a>
      </p>
      <h1>Admin</h1>

      <div
        className="tabs admin-tabs"
        role="tablist"
        aria-label="Admin sections"
        onKeyDown={onKey}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={tab === t.id ? "on" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        tabIndex={0}
        className="tab-panel"
      >
        {tab === "activity" ? (
          <Activity version={version} />
        ) : tab === "plans" ? (
          <Plans version={version} onChanged={changed} />
        ) : tab === "orders" ? (
          <Orders version={version} />
        ) : error && !overview ? (
          <ErrorBox message={error} onRetry={load} />
        ) : !overview ? (
          <Loading
            kind={
              tab === "courses"
                ? "courses"
                : tab === "learners"
                  ? "learners"
                  : "overview"
            }
          />
        ) : tab === "overview" ? (
          <Overview data={overview} onOpen={setOpenId} />
        ) : tab === "courses" ? (
          <Courses courses={overview.courses} onChanged={changed} />
        ) : (
          <Learners
            courses={overview.courses}
            version={version}
            onOpen={setOpenId}
          />
        )}
      </div>

      {openId && (
        <LearnerPanel
          userId={openId}
          onClose={() => setOpenId(null)}
          onChanged={changed}
        />
      )}
    </main>
  );
}
