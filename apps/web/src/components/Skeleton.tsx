import { useLayoutEffect } from "react";
import type { CSSProperties } from "react";
import { readNavOpen } from "../lib/visualNav";

// Skeleton placeholders: grey shapes shaped like the page that is about to appear.
// They replace spinners everywhere, so the layout does not jump when the real content arrives.

export function Sk({
  w,
  h,
  className = "",
}: {
  w?: string;
  h?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`sk ${className}`}
      style={{ width: w, height: h } as CSSProperties}
    />
  );
}

// Text-like lines. The last one is shorter, like the end of a paragraph.
function Lines({ n = 2, last = "62%" }: { n?: number; last?: string }) {
  return (
    <div className="sk-stack" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <Sk key={i} h="0.9rem" w={i === n - 1 && n > 1 ? last : "100%"} />
      ))}
    </div>
  );
}

// Tells screen readers "loading" once, while the grey shapes themselves stay silent.
function Announce({ label }: { label: string }) {
  return (
    <span className="sr-only" role="status">
      {label}
    </span>
  );
}

/* ---------- landing + dashboard ---------- */

// Cards for the course list on the landing page (they sit inside <div className="catalog">).
export function CatalogSkeleton({ count = 2 }: { count?: number }) {
  return (
    <>
      <Announce label="Loading courses…" />
      {Array.from({ length: count }, (_, i) => (
        <article className="card sk-card" aria-hidden="true" key={i}>
          <Sk className="sk-thumb" />
          <Sk h="1.3rem" w="70%" />
          <Lines n={2} />
          <Sk h="0.9rem" w="28%" />
        </article>
      ))}
    </>
  );
}

function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="stats kpis" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="stat" key={i}>
          <Sk h="1.9rem" w="45%" className="on-color" />
          <Sk h="0.8rem" w="80%" className="on-color" />
        </div>
      ))}
    </div>
  );
}

// Home (the default section): heading, then the course rows.
function HomeRowSkeleton() {
  return (
    <div className="home-row">
      <Sk className="sk-home-thumb" />
      <div className="home-info">
        <Sk h="1.2rem" w="75%" />
        <Sk h="0.85rem" w="55%" />
      </div>
      <div className="home-buy">
        <Sk h="1.2rem" w="6rem" />
        <Sk h="2.4rem" w="7rem" className="sk-round" />
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="home-head">
        <Sk h="2rem" w="min(14rem, 70%)" />
      </div>
      <div className="home-list">
        <HomeRowSkeleton />
        <HomeRowSkeleton />
        <HomeRowSkeleton />
      </div>
    </div>
  );
}

// Group study tab: the "Create a meeting" form (also used while the teams load inside the real tab).
export function MeetingFormSkeleton() {
  return (
    <section className="card gs-create" aria-busy="true">
      <Announce label="Loading your team…" />
      <div className="sk-stack" aria-hidden="true">
        <Sk h="1.5rem" w="12rem" />
        <Sk h="0.9rem" w="8rem" />
        <Sk h="2.8rem" w="100%" />
        <Sk h="0.9rem" w="4rem" />
        <div className="gs-courses">
          {[0, 1, 2].map((i) => (
            <Sk key={i} className="sk-thumb" />
          ))}
        </div>
        <Sk h="0.9rem" w="4rem" />
        <div className="gs-chips">
          {["6.5rem", "6.5rem", "6.5rem", "8rem"].map((w, i) => (
            <Sk key={i} h="44px" w={w} className="sk-round" />
          ))}
        </div>
        <Sk h="2.75rem" w="11rem" className="sk-round" />
      </div>
    </section>
  );
}

export function MeetingListSkeleton() {
  return (
    <div className="meet-grid" aria-busy="true">
      <Announce label="Loading meetings…" />
      {[0, 1].map((i) => (
        <article className="meet-card" aria-hidden="true" key={i}>
          <Sk className="sk-home-thumb" />
          <div className="meet-body sk-stack">
            <Sk h="1.2rem" w="70%" />
            <Sk h="0.85rem" w="55%" />
            <Sk h="1.1rem" w="45%" />
            <Sk h="30px" w="80%" className="sk-round" />
            <Sk h="2.75rem" w="10rem" className="sk-round" />
          </div>
        </article>
      ))}
    </div>
  );
}

function StudyTabSkeleton() {
  return (
    <>
      <h1>Group study</h1>
      <Sk h="0.9rem" w="min(30rem, 90%)" className="sk-sub" />
      <MeetingFormSkeleton />
      <h2 className="gs-h">Meetings</h2>
      <MeetingListSkeleton />
    </>
  );
}

function ConnectSkeleton() {
  return (
    <>
      <h1>Connect</h1>
      <div className="dash-main-full">
        <section className="card sk-stack" aria-hidden="true">
          <Sk h="1.5rem" w="min(16rem, 70%)" />
          <Lines n={2} />
          <Sk h="3rem" w="100%" />
          <div className="tabs app-tabs">
            {["8rem", "9.5rem", "8.5rem", "6.5rem", "10rem"].map((w, i) => (
              <Sk key={i} h="44px" w={w} className="sk-round" />
            ))}
          </div>
          <Sk h="4rem" w="100%" />
          <Lines n={2} />
        </section>
      </div>
    </>
  );
}

function AccountSkeleton() {
  return (
    <>
      <h1>Account</h1>
      <section className="card account-links sk-stack" aria-hidden="true">
        <Sk h="2.75rem" w="100%" />
        <Sk h="2.75rem" w="100%" />
        <Sk h="0.8rem" w="70%" />
      </section>
    </>
  );
}

export type DashboardSection = "home" | "study" | "connect" | "account";

const SECTION_SKELETONS = {
  home: HomeSkeleton,
  study: StudyTabSkeleton,
  connect: ConnectSkeleton,
  account: AccountSkeleton,
};

// The dashboard while the status loads: the section bar (pills on wide screens, a bar at the bottom on phones),
// then the outline of the section named in the address (#study, #connect...). No name means Home.
export function DashboardSkeleton({ section }: { section?: DashboardSection }) {
  const hash = section ?? window.location.hash.slice(1);
  const Body =
    SECTION_SKELETONS[hash as DashboardSection] ?? SECTION_SKELETONS.home;
  return (
    <main className="dash dash-wide" aria-busy="true">
      <Announce label="Loading your dashboard…" />
      <div className="bottom-tabs" aria-hidden="true">
        {["2.8rem", "5.5rem", "4rem", "4.2rem"].map((w, i) => (
          <span className="sk-tab" key={i}>
            <Sk className="sk-tab-ico" />
            <Sk h="0.8rem" w={w} />
          </span>
        ))}
      </div>
      <Body />
    </main>
  );
}

/* ---------- visual lessons (/learn) + group-study room (/study) ---------- */

export function LessonListSkeleton() {
  return (
    <div className="sk-stack" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div className="sk-list-row sk-lesson-row" key={i}>
          <Sk h="26px" w="26px" className="sk-round" />
          <Sk h="0.9rem" w={`${80 - ((i * 13) % 35)}%`} />
        </div>
      ))}
    </div>
  );
}

// One lesson: title and facts, "what you will learn", then the diagram lab with its step text and buttons.
export function LessonSkeleton() {
  return (
    <article className="player" aria-busy="true">
      <Announce label="Loading the lesson…" />
      <header className="lead sk-stack" aria-hidden="true">
        <Sk h="2.2rem" w="min(28rem, 80%)" />
        <Sk h="0.9rem" w="min(34rem, 95%)" />
        <div className="sk-chips">
          {[0, 1, 2].map((i) => (
            <Sk key={i} h="1.9rem" w="6.5rem" className="sk-round" />
          ))}
        </div>
        <Sk h="6rem" className="sk-round-lg" />
      </header>
      <div className="work" aria-hidden="true">
        <section className="lab sk-lab">
          <Sk h="3.5rem" />
          <Sk className="sk-stage" />
          <Sk h="1.6rem" className="sk-round" />
          <Sk h="1.3rem" w="50%" />
          <Lines n={2} />
          <div className="sk-chips">
            {[0, 1, 2, 3].map((i) => (
              <Sk key={i} h="44px" w="5.5rem" className="sk-round" />
            ))}
          </div>
        </section>
        <section className="deeper sk-lab">
          <Sk h="1rem" w="35%" />
          <Sk h="1.4rem" w="70%" />
          <Lines n={3} />
          <Lines n={4} />
          <Lines n={3} />
        </section>
      </div>
    </article>
  );
}

// The whole /learn page, for the moment before we know who is logged in.
export function VisualPageSkeleton() {
  // Same header, list and lesson shapes as the real page while it loads, so one outline carries on to the next.
  // The list column follows the learner's saved choice, exactly like the real page, so nothing jumps sideways.
  // (No second "Loading" announcement here: LessonSkeleton already says it once.)
  const navOpen = readNavOpen();
  return (
    <main className="visual" aria-busy="true">
      <header className="top" aria-hidden="true">
        <span className="navtoggle" />
        <Sk h="1.1rem" w="min(14rem, 45%)" />
        <span className="progress">
          <Sk h="0.5rem" w="140px" className="sk-round" />
          <Sk h="0.8rem" w="4.5rem" />
        </span>
      </header>
      <div className={navOpen ? "layout" : "layout nav-off"}>
        <nav hidden={!navOpen} aria-hidden="true">
          <LessonListSkeleton />
        </nav>
        {navOpen && <div className="scrim" aria-hidden />}
        <section className="content">
          <LessonSkeleton />
        </section>
      </div>
    </main>
  );
}

// /study while the room opens: title, then the "join the meeting" card.
export function StudyRoomSkeleton() {
  return (
    <main className="study" aria-busy="true">
      <Announce label="Opening your study room…" />
      <div className="sk-stack" aria-hidden="true">
        <Sk h="2.2rem" w="min(22rem, 80%)" className="sk-heading" />
        <section className="card sk-stack">
          <Lines n={3} />
          <div className="sk-chips">
            <Sk h="2.75rem" w="14rem" />
            <Sk h="2.75rem" w="11rem" className="sk-round" />
          </div>
          <Sk h="0.8rem" w="75%" />
        </section>
      </div>
    </main>
  );
}

// The landing page before its animation is ready: grey shapes in the places the first scene puts its words and
// Arun, so nothing jumps when the real scene fades in. Used inside the scroll story while its pictures load
// (loader = true: the engine fades it out) and on its own while the login state is checked.
export function StorySkeleton({ loader = false }: { loader?: boolean }) {
  return (
    <div
      className="st-sk"
      data-st={loader ? "loader" : undefined}
      role="status"
    >
      <span className="sr-only">Loading…</span>
      <div className="st-sk-lab" aria-hidden="true">
        <Sk h="1.7rem" w="9.5rem" className="sk-round-lg" />
      </div>
      <div
        className="st-it st-c0 st-sk-copy"
        style={{ "--o": 1 } as CSSProperties}
        aria-hidden="true"
      >
        <Sk w="92%" className="st-sk-h1" />
        <Sk w="68%" className="st-sk-h1" />
        <div className="sk-stack st-sk-p">
          <Sk h="1rem" w="100%" />
          <Sk h="1rem" w="94%" />
          <Sk h="1rem" w="56%" />
        </div>
        <Sk h="3.2rem" w="11.5rem" className="sk-round" />
      </div>
      {/* Same box as the real picture of Arun (.st-hv), so he does not jump when the first frame is drawn. */}
      <div className="st-act st-hv st-sk-fig" aria-hidden="true">
        <Sk className="st-sk-arun" />
      </div>
    </div>
  );
}

// The landing page while the login state is still being checked. The header floats over it, as over the story.
export function LandingSkeleton() {
  useLayoutEffect(() => {
    document.documentElement.classList.add("story-on");
    return () => document.documentElement.classList.remove("story-on");
  }, []);
  return (
    <main className="story-main" aria-busy="true">
      <div className="story">
        <StorySkeleton />
      </div>
    </main>
  );
}

// The login page while the login state is checked: same two columns as <Login />, picture panel (hidden on phones
// by the same CSS) and the panel with back link, tag, sign-in card and the three points.
export function LoginSkeleton() {
  return (
    <main className="login" aria-busy="true">
      <Announce label="Loading…" />
      <div className="login-art" aria-hidden="true">
        <Sk className="sk-login-art" />
      </div>
      <div className="login-panel" aria-hidden="true">
        <Sk h="0.9rem" w="4.5rem" className="sk-back" />
        <Sk h="1.7rem" w="12rem" className="sk-round sk-login-tag" />
        <section className="card auth sk-login-card">
          <Sk h="1.9rem" w="60%" />
          <Sk h="0.9rem" w="85%" />
          <Sk h="2.9rem" w="100%" className="sk-round" />
        </section>
        <div className="sk-stack sk-login-points">
          <Sk h="0.9rem" w="62%" />
          <Sk h="0.9rem" w="80%" />
          <Sk h="0.9rem" w="70%" />
        </div>
      </div>
    </main>
  );
}

// The "Allow this app?" card.
export function ConsentSkeleton() {
  return (
    <main className="center" aria-busy="true">
      <Announce label="Loading…" />
      <section className="card auth consent sk-consent" aria-hidden="true">
        <Sk h="1.6rem" w="60%" />
        <Lines n={3} />
        <Sk h="2.8rem" w="100%" className="sk-round" />
        <Sk h="2.8rem" w="100%" className="sk-round" />
      </section>
    </main>
  );
}

/* ---------- shop + info pages ---------- */

// /checkout/:id while the plan loads: the plan on the left, the order summary card on the right.
export function CheckoutSkeleton() {
  return (
    <main className="shop" aria-busy="true">
      <Announce label="Loading checkout…" />
      <p>
        <a href="/pricing">← Back to the plans</a>
      </p>
      <h1>Checkout</h1>
      <div className="checkout-grid" aria-hidden="true">
        <section className="checkout-course">
          <Sk h="1.6rem" w="40%" />
          <Lines n={4} />
          <Sk h="1rem" w="10rem" className="sk-heading" />
          <Lines n={3} />
        </section>
        <section className="card order-box sk-stack">
          <Sk h="1.4rem" w="65%" />
          <div className="sk-list">
            {Array.from({ length: 4 }, (_, i) => (
              <div className="sk-order-row" key={i}>
                <Sk h="0.9rem" w="5rem" />
                <Sk h="0.9rem" w="4rem" />
              </div>
            ))}
          </div>
          <div className="sk-check">
            <Sk h="1.1rem" w="1.1rem" />
            <Lines n={2} />
          </div>
          <Sk h="2.75rem" w="100%" className="sk-round" />
          <Sk h="0.8rem" w="80%" />
        </section>
      </div>
    </main>
  );
}

// My purchases while the orders load: the same card grid as the real page.
export function PurchasesSkeleton({ count = 2 }: { count?: number }) {
  return (
    <>
      <Announce label="Loading your purchases…" />
      <div className="purchase-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <section className="card purchase sk-purchase" key={i}>
            <div className="sk-course-head">
              <Sk h="1.3rem" w="55%" />
              <Sk h="1.3rem" w="4.5rem" className="sk-round" />
            </div>
            <Sk h="0.85rem" w="45%" />
          </section>
        ))}
      </div>
    </>
  );
}

// The plan tiles on /pricing.
export function PlanGridSkeleton() {
  return (
    <>
      <Announce label="Loading plans…" />
      <div className="plan-grid" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <section className="card plan-tile sk-stack" key={i}>
            <Sk h="1.5rem" w="45%" />
            <Sk h="2rem" w="65%" />
            <Lines n={3} />
            <Sk h="1rem" w="55%" />
            <Lines n={2} />
            <Sk h="2.75rem" w="100%" className="sk-round" />
          </section>
        ))}
      </div>
    </>
  );
}

// /payment/success while we ask the server whether the course is open.
export function ResultSkeleton() {
  return (
    <div className="sk-stack" aria-hidden="true">
      <Lines n={2} last="50%" />
      <Sk h="2.75rem" w="12rem" className="sk-round" />
    </div>
  );
}

// The whole /purchases page (heading + cards), for the moment before we know if anyone is logged in.
export function PurchasesPageSkeleton() {
  return (
    <main className="shop" aria-busy="true">
      <header className="page-head">
        <span className="tag">Orders</span>
        <h1>My purchases</h1>
      </header>
      <PurchasesSkeleton />
    </main>
  );
}

// The whole /payment/success page in its "checking with the bank" state.
export function ResultPageSkeleton() {
  return (
    <main className="shop narrow" aria-busy="true">
      <h1>Confirming your payment…</h1>
      <p className="muted">One moment. We are checking with the bank.</p>
      <ResultSkeleton />
    </main>
  );
}

// The price list on the FAQ page.
export function PriceListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <>
      <Announce label="Loading prices…" />
      <div className="sk-price-list" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <div className="sk-price-row" key={i}>
            <Sk h="1rem" w={`${58 - i * 12}%`} />
            <Sk h="1rem" w="4rem" />
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- admin ---------- */

function ListCardSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <section className="card" aria-hidden="true">
      <Sk h="1.4rem" w="50%" />
      <Sk h="0.8rem" w="85%" />
      <div className="sk-list">
        {Array.from({ length: rows }, (_, i) => (
          <div className="sk-list-row" key={i}>
            <Sk h="0.7rem" w="0.7rem" className="sk-round" />
            <Sk h="0.9rem" w={`${88 - ((i * 13) % 35)}%`} />
          </div>
        ))}
      </div>
    </section>
  );
}

function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="sk-table" aria-hidden="true">
      <div className="sk-table-row head">
        {Array.from({ length: 5 }, (_, i) => (
          <Sk key={i} h="0.8rem" w="60%" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div className="sk-table-row" key={r}>
          <Sk h="0.95rem" w={`${90 - ((r * 11) % 30)}%`} />
          <Sk h="0.95rem" w="60%" />
          <Sk h="0.95rem" w="55%" />
          <Sk h="0.95rem" w="80%" className="sk-round" />
          <Sk h="0.95rem" w="45%" />
        </div>
      ))}
    </div>
  );
}

// The Courses tab: one card per course with its picture, name, numbers, button and lesson funnel.
function AdminCoursesSkeleton() {
  return (
    <>
      {[0, 1].map((c) => (
        <section className="card sk-stack" aria-hidden="true" key={c}>
          <div className="admin-course-thumb">
            <Sk className="sk-thumb" />
          </div>
          <div className="sk-course-head">
            <Sk h="1.5rem" w="45%" />
            <Sk h="1.4rem" w="6rem" className="sk-round" />
          </div>
          <Sk h="0.9rem" w="80%" />
          <Sk h="2.75rem" w="9rem" className="sk-round" />
          {[0, 1, 2, 3].map((i) => (
            <div className="sk-order-row" key={i}>
              <Sk h="0.9rem" w="35%" />
              <Sk h="0.9rem" w="45%" className="sk-round" />
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

// The Plans tab: the intro card with "New plan", then one card per plan.
function AdminPlansSkeleton() {
  return (
    <>
      <section className="card sk-stack" aria-hidden="true">
        <Sk h="1.5rem" w="14rem" />
        <Lines n={3} />
        <Sk h="2.75rem" w="8rem" className="sk-round" />
      </section>
      {[0, 1].map((i) => (
        <section className="card sk-stack" aria-hidden="true" key={i}>
          <div className="sk-course-head">
            <Sk h="1.5rem" w="30%" />
            <Sk h="1.4rem" w="6rem" className="sk-round" />
          </div>
          <Sk h="1.6rem" w="12rem" />
          <Lines n={3} />
          <div className="sk-chips">
            <Sk h="2.75rem" w="6rem" className="sk-round" />
            <Sk h="2.75rem" w="9rem" className="sk-round" />
            <Sk h="2.75rem" w="7rem" className="sk-round" />
          </div>
        </section>
      ))}
    </>
  );
}

export type AdminSkeletonKind =
  | "overview"
  | "courses"
  | "learners"
  | "plans"
  | "orders"
  | "table"
  | "lists"
  | "drawer";

export function AdminSkeleton({
  kind = "overview",
}: {
  kind?: AdminSkeletonKind;
}) {
  let body;
  if (kind === "overview") {
    body = (
      <>
        <StatsSkeleton count={7} />
        <section className="card" aria-hidden="true">
          <Sk h="1.5rem" w="30%" />
          <div className="chart-row">
            <Sk h="11rem" className="sk-round-lg" />
            <Sk h="11rem" className="sk-round-lg" />
          </div>
        </section>
        <div className="two-col">
          <ListCardSkeleton />
          <ListCardSkeleton />
        </div>
      </>
    );
  } else if (kind === "courses") {
    body = <AdminCoursesSkeleton />;
  } else if (kind === "plans") {
    body = <AdminPlansSkeleton />;
  } else if (kind === "orders") {
    body = (
      <section className="card" aria-hidden="true">
        <Sk h="1.5rem" w="8rem" />
        <Sk h="0.8rem" w="85%" className="sk-heading" />
        <TableSkeleton />
      </section>
    );
  } else if (kind === "learners") {
    body = (
      <section className="card" aria-hidden="true">
        <div className="filters">
          {[0, 1, 2, 3, 4].map((i) => (
            <Sk key={i} h="2.75rem" w={i === 0 ? "16rem" : "9rem"} />
          ))}
        </div>
        <div className="list-bar">
          <Sk h="0.9rem" w="7rem" />
          <Sk h="2.4rem" w="9rem" className="sk-round" />
        </div>
        <TableSkeleton />
      </section>
    );
  } else if (kind === "table") {
    body = <TableSkeleton />;
  } else if (kind === "lists") {
    body = (
      <div className="two-col">
        <ListCardSkeleton rows={7} />
        <ListCardSkeleton rows={7} />
      </div>
    );
  } else {
    body = (
      <div className="sk-stack sk-drawer" aria-hidden="true">
        <Sk h="1.5rem" w="75%" />
        <div className="sk-facts">
          <Sk h="3rem" className="sk-round-lg" />
          <Sk h="3rem" className="sk-round-lg" />
        </div>
        <Lines n={3} />
        <Sk h="6rem" className="sk-round-lg" />
      </div>
    );
  }
  return (
    <div aria-busy="true">
      <Announce label="Loading…" />
      {body}
    </div>
  );
}

// The whole admin page: back link, heading, the six tabs, then the overview. One skeleton for the login
// check and the admin check, so nothing is swapped for a different shape when the real page arrives.
export function AdminPageSkeleton() {
  return (
    <main className="admin" aria-busy="true">
      <p>
        <a href="/">← Your courses</a>
      </p>
      <h1>Admin</h1>
      <div className="tabs admin-tabs" aria-hidden="true">
        {["6rem", "5.8rem", "5.2rem", "4rem", "4.6rem", "5.2rem"].map(
          (w, i) => (
            <Sk key={i} h="2.4rem" w={w} className="sk-round" />
          ),
        )}
      </div>
      <div className="tab-panel">
        <AdminSkeleton kind="overview" />
      </div>
    </main>
  );
}
