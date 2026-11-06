import { useCallback, useEffect, useState } from "react";
import type { Session } from "../../lib/auth";
import AuthForm from "../auth/AuthForm";
import { getMyOrders } from "../../lib/api";
import type { MyOrder } from "../../lib/api";
import { formatMoney } from "../../lib/money";
import { shortDate } from "../admin/format";
import { PurchasesSkeleton } from "../../components/Skeleton";
import {
  BUSINESS_NAME,
  BUSINESS_PLACE,
  CONTACT_EMAIL,
  SITE_NAME,
} from "../../config/site";
import Icon from "../../components/Icon";

// My purchases: every payment, with a receipt that can be printed or saved as a PDF.
// This is a payment receipt. It is not a GST tax invoice (the seller is not registered for GST).
export default function Purchases({ session }: { session: Session | null }) {
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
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
        <span className="tag">Receipts</span>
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
          You have not bought a course yet. <a href="/">See the courses</a>.
        </p>
      )}
      <div className="purchase-grid">
        {(orders ?? []).map((o) => (
          <section className="card purchase" key={o.id}>
            <div className="course-head">
              <h2>{o.courseTitle}</h2>
              <span
                className={`state-pill ${o.status === "paid" ? "live" : "draft"}`}
              >
                {o.status === "paid" ? "Paid" : "Refunded"}
              </span>
            </div>
            <p className="muted small">
              {formatMoney(o.amount, o.currency)} · {shortDate(o.paidAt)} ·
              Receipt {o.receiptNo}
            </p>
            <button
              className="small-btn"
              onClick={() => setOpen(open === o.id ? null : o.id)}
              aria-expanded={open === o.id}
            >
              {open === o.id ? "Hide receipt" : "View receipt"}
            </button>
            {open === o.id && (
              <div className="receipt" id="receipt-print">
                <h3>Payment receipt</h3>
                <dl className="order-lines">
                  <div>
                    <dt>Receipt no.</dt>
                    <dd>{o.receiptNo}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{shortDate(o.paidAt)}</dd>
                  </div>
                  <div>
                    <dt>Sold by</dt>
                    <dd>
                      {BUSINESS_NAME}, {BUSINESS_PLACE} ({SITE_NAME})
                    </dd>
                  </div>
                  <div>
                    <dt>Bought by</dt>
                    <dd>{session.user.email}</dd>
                  </div>
                  <div>
                    <dt>Course</dt>
                    <dd>{o.courseTitle}</dd>
                  </div>
                  <div>
                    <dt>Payment ID</dt>
                    <dd>{o.paymentId ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>GST</dt>
                    <dd>Not charged</dd>
                  </div>
                  <div className="total">
                    <dt>
                      {o.status === "paid"
                        ? "Amount paid"
                        : "Amount (refunded)"}
                    </dt>
                    <dd>{formatMoney(o.amount, o.currency)}</dd>
                  </div>
                </dl>
                <p className="muted small">
                  This is a payment receipt, not a GST tax invoice. Questions?{" "}
                  {CONTACT_EMAIL}
                </p>
                <button
                  className="small-btn no-print"
                  onClick={() => window.print()}
                >
                  <Icon name="printer" />
                  Print or save as PDF
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
