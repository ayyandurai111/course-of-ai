import { useLayoutEffect } from "react";
import type { CSSProperties } from "react";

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

function CourseRowSkeleton() {
  return (
    <div className="sk-course" aria-hidden="true">
      <Sk className="sk-thumb" />
      <div className="sk-course-head">
        <Sk h="1.3rem" w="55%" />
        <Sk h="1.3rem" w="5.5rem" className="sk-round" />
      </div>
      <Lines n={2} />
      <Sk h="0.9rem" w="100%" className="sk-round" />
      <Sk h="2.6rem" w="9rem" className="sk-round" />
    </div>
  );
}

function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="stats" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="stat" key={i}>
          <Sk h="1.9rem" w="45%" className="on-color" />
          <Sk h="0.8rem" w="80%" className="on-color" />
        </div>
      ))}
    </div>
  );
}

// One enrolled-course row, the same shape as the "My courses" card: thumbnail on the left,
// name + status, progress bar, progress text and the copy button on the right.
function MyCourseRowSkeleton() {
  return (
    <div className="course-row sk-mc" aria-hidden="true">
      <div className="mc-grid">
        <Sk className="sk-thumb sk-mc-thumb" />
        <div className="sk-mc-body">
          <div className="sk-course-head">
            <Sk h="1.3rem" w="55%" />
            <Sk h="1.3rem" w="5.5rem" className="sk-round" />
          </div>
          <Sk h="0.7rem" w="100%" className="sk-round" />
          <Sk h="0.9rem" w="80%" />
          <Sk h="2.6rem" w="12rem" className="sk-round" />
        </div>
      </div>
    </div>
  );
}

// The dashboard while the status loads. It follows the real page: the section bar (pills on wide screens,
// a bar at the bottom on phones), then the heading and subtitle, then a "My courses" card with one row.
export function DashboardSkeleton() {
  return (
    <main className="dash dash-wide" aria-busy="true">
      <Announce label="Loading your dashboard…" />
      <div className="bottom-tabs" aria-hidden="true">
        {["5.5rem", "5.5rem", "4rem", "4.2rem"].map((w, i) => (
          <span className="sk-tab" key={i}>
            <Sk className="sk-tab-ico" />
            <Sk h="0.8rem" w={w} />
          </span>
        ))}
      </div>
      <Sk h="2.2rem" w="min(14rem, 60%)" />
      <Sk h="0.9rem" w="min(24rem, 90%)" className="sk-sub" />
      <div className="dash-main-full">
        <section className="card" aria-hidden="true">
          <MyCourseRowSkeleton />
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

// /courses/:id while the course loads. Same two columns as the real page: text on the left, buy card on the right.
export function CourseDetailSkeleton() {
  return (
    <main className="shop" aria-busy="true">
      <Announce label="Loading the course…" />
      <div aria-hidden="true">
        <Sk h="1rem" w="7rem" className="sk-back" />
        <div className="shop-grid">
          <div className="sk-stack sk-shop-main">
            <Sk h="2.2rem" w="min(26rem, 85%)" />
            <Lines n={3} last="55%" />
            <div className="sk-chips">
              <Sk h="1.6rem" w="5rem" className="sk-round" />
              <Sk h="1.6rem" w="6.5rem" className="sk-round" />
              <Sk h="1.6rem" w="4.5rem" className="sk-round" />
            </div>
            <Sk h="1.4rem" w="12rem" className="sk-heading" />
            <div className="sk-list">
              {Array.from({ length: 5 }, (_, i) => (
                <Sk key={i} h="0.95rem" w={`${92 - ((i * 9) % 30)}%`} />
              ))}
            </div>
          </div>
          <aside className="card buy-card sk-buy">
            <Sk className="sk-thumb" />
            <Sk h="2rem" w="40%" />
            <Lines n={2} />
            <Sk h="2.75rem" w="100%" className="sk-round" />
          </aside>
        </div>
      </div>
    </main>
  );
}

// /checkout/:id while the course loads: title, the order summary card, the checkbox and the Pay button.
export function CheckoutSkeleton() {
  return (
    <main className="shop narrow" aria-busy="true">
      <Announce label="Loading checkout…" />
      <div aria-hidden="true">
        <Sk h="1rem" w="9rem" className="sk-back" />
        <Sk h="2.2rem" w="11rem" className="sk-heading" />
        <section className="card order-box">
          <Sk h="1.4rem" w="65%" />
          <div className="sk-list">
            {Array.from({ length: 3 }, (_, i) => (
              <div className="sk-order-row" key={i}>
                <Sk h="0.9rem" w="4rem" />
                <Sk h="0.9rem" w="5rem" />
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

// My purchases while the orders load.
export function PurchasesSkeleton({ count = 2 }: { count?: number }) {
  return (
    <>
      <Announce label="Loading your purchases…" />
      {Array.from({ length: count }, (_, i) => (
        <section
          className="card purchase sk-purchase"
          aria-hidden="true"
          key={i}
        >
          <div className="sk-course-head">
            <Sk h="1.3rem" w="55%" />
            <Sk h="1.3rem" w="4.5rem" className="sk-round" />
          </div>
          <Sk h="0.85rem" w="75%" />
          <Sk h="2.2rem" w="8rem" className="sk-round" />
        </section>
      ))}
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
    <main className="shop narrow" aria-busy="true">
      <h1>My purchases</h1>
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

export type AdminSkeletonKind =
  "overview" | "courses" | "table" | "lists" | "drawer";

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
    body = (
      <>
        <section className="card" aria-hidden="true">
          <Sk h="1.5rem" w="30%" />
          <CourseRowSkeleton />
        </section>
        <section className="card" aria-hidden="true">
          <Sk h="1.5rem" w="30%" />
          <CourseRowSkeleton />
        </section>
      </>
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

// The whole admin page: back link, heading, the five tabs, then the overview. One skeleton for the login
// check and the admin check, so nothing is swapped for a different shape when the real page arrives.
export function AdminPageSkeleton() {
  return (
    <main className="admin" aria-busy="true">
      <p>
        <a href="/">← Your courses</a>
      </p>
      <h1>Admin</h1>
      <div className="tabs admin-tabs" aria-hidden="true">
        {["5.2rem", "5.6rem", "5.2rem", "8.4rem", "5.2rem"].map((w, i) => (
          <Sk key={i} h="2.4rem" w={w} className="sk-round" />
        ))}
      </div>
      <div className="tab-panel">
        <AdminSkeleton kind="overview" />
      </div>
    </main>
  );
}
