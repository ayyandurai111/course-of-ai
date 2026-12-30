import { useEffect, useState } from "react";
import { getPublicPlans, getStatus } from "../../lib/api";
import type { MySubscription, PublicPlan } from "../../lib/api";
import { formatMoney, periodName } from "../../lib/money";
import { setPageMeta } from "../../lib/meta";
import { SITE_NAME } from "../../config/site";
import { PlanGridSkeleton } from "../../components/Skeleton";
import Icon from "../../components/Icon";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// /pricing: the subscription plans on sale. One plan opens many courses.
export default function Pricing({ signedIn = false }: { signedIn?: boolean }) {
  const [plans, setPlans] = useState<PublicPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<MySubscription[]>([]);

  useEffect(() => {
    setPageMeta({
      title: "Pricing",
      description: `Subscription plans for ${SITE_NAME}. One plan opens many courses.`,
      path: "/pricing",
    });
    getPublicPlans()
      .then(setPlans)
      .catch((e: Error) => setError(e.message));
  }, []);

  // The plans this learner already has (only asked when signed in). A failed answer changes nothing.
  useEffect(() => {
    if (!signedIn) return setMine([]);
    getStatus()
      .then((s) =>
        setMine(s.subscriptions.filter((x) => !x.expired && !x.sharedBy)),
      )
      .catch(() => setMine([]));
  }, [signedIn]);

  return (
    <main className="shop">
      <header className="page-head">
        <span className="tag">Plans</span>
        <h1>Pricing</h1>
        <p className="lead">
          Pick a plan and every course in it opens for you, in your AI app and
          on the website. The first lessons of every course are free to try,
          with no plan.
        </p>
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!plans && !error && <PlanGridSkeleton />}
      {plans && plans.length === 0 && (
        <p className="muted">
          Plans are coming soon. You can still try the free lessons of every
          course. <a href="/">See the courses</a>.
        </p>
      )}

      <div className="plan-grid">
        {(plans ?? []).map((p) => {
          const have = mine.find((m) => m.planId === p.id);
          return (
            <section className="card plan-tile" key={p.id} aria-label={p.name}>
              <h2>{p.name}</h2>
              <p className="plan-amount">
                <strong>{formatMoney(p.priceCents, p.currency)}</strong>
                <span className="muted"> / {periodName(p.durationMonths)}</span>
              </p>
              {p.seats > 1 && (
                <p className="muted small">
                  One price, up to {p.seats} people, with group study
                </p>
              )}
              {p.features.length > 0 && (
                <ul className="tick-list">
                  {p.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              )}
              <h3 className="plan-sub">
                {p.courses.length === 1
                  ? "Includes 1 course"
                  : `Includes ${p.courses.length} courses`}
              </h3>
              <ul className="plan-courses-list">
                {p.courses.map((c) => (
                  <li key={c.id}>
                    <a href={`/learn/${c.id}`}>{c.title}</a>
                  </li>
                ))}
              </ul>
              {have ? (
                <>
                  <a className="secondary buy-btn" href="/dashboard#home">
                    <Icon name="book" />
                    Open my courses
                  </a>
                  <p className="muted small">
                    You are subscribed until {date(have.expiresAt)}.
                  </p>
                </>
              ) : (
                <a className="primary buy-btn" href={`/checkout/${p.id}`}>
                  <Icon name="card" />
                  {`Subscribe for ${formatMoney(p.priceCents, p.currency)}`}
                </a>
              )}
            </section>
          );
        })}
      </div>
      {plans && plans.length > 0 && (
        <p className="muted small">
          All sales are final. No GST is added. A plan ends after its period and
          does not renew by itself: you can subscribe again any time. Please
          read the <a href="/refund">Refund Policy</a> before you pay.
        </p>
      )}
    </main>
  );
}
