import { useCallback, useEffect, useState } from "react";
import type { Session } from "../../lib/auth";
import AuthForm from "../auth/AuthForm";
import { getMyOrders } from "../../lib/api";
import type { MyOrder } from "../../lib/api";
import { formatMoney } from "../../lib/money";
import { shortDate } from "../admin/format";
import { PurchasesSkeleton } from "../../components/Skeleton";
import Icon from "../../components/Icon";

// My purchases: every payment the learner made, with its status.
export default function Purchases({ session }: { session: Session | null }) {
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const signedIn = Boolean(session);

  const load = useCallback(() => {
    setError(null);
    getMyOrders()
      .then((r) => setOrders(r.orders))
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (signedIn) load();
  }, [signedIn, load]);

  if (!session)
    return (
      <main className="center">
        <h2>Log in to see your purchases</h2>
        <AuthForm />
      </main>
    );

  return (
    <main className="shop">
      <header className="page-head">
        <span className="tag">Orders</span>
        <h1>My purchases</h1>
      </header>
      {error && (
        <div role="alert">
          <p className="error">{error}</p>
          <button className="small-btn" onClick={load}>
            <Icon name="refresh" />
            Try again
          </button>
        </div>
      )}
      {!orders && !error && <PurchasesSkeleton />}
      {orders && orders.length === 0 && (
        <p className="muted">
          You have not subscribed to a plan yet.{" "}
          <a href="/pricing">See the plans</a>.
        </p>
      )}
      <div className="purchase-grid">
        {(orders ?? []).map((o) => (
          <section className="card purchase" key={o.id}>
            <div className="course-head">
              <h2>{o.title}</h2>
              <span
                className={`state-pill ${o.status === "paid" ? "live" : "draft"}`}
              >
                {o.status === "paid" ? "Paid" : "Refunded"}
              </span>
            </div>
            <p className="muted small">
              {formatMoney(o.amount, o.currency)} · {shortDate(o.paidAt)}
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
