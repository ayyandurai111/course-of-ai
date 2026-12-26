import { useCallback, useEffect, useState } from "react";
import { getAdminOrders } from "../../lib/api";
import type { AdminOrders } from "../../lib/api";
import { formatMoney } from "../../lib/money";
import { shortDate } from "./format";
import { Empty, ErrorBox, Loading } from "./Notice";

// Money in: every payment, with its status. Prices are set on the Plans tab.
export default function Orders({ version }: { version: number }) {
  const [data, setData] = useState<AdminOrders | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getAdminOrders()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load, version]);

  if (error && !data) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Loading kind="orders" />;

  const totals = Object.entries(data.totals);
  return (
    <section className="card" aria-label="Orders">
      <h2>Orders</h2>
      <p className="muted small">
        {totals.length === 0
          ? "No payments yet"
          : `Money received (not counting refunds): ${totals.map(([cur, n]) => formatMoney(n, cur)).join(" + ")}`}
        . To refund a payment, use the Razorpay dashboard. The plan closes by
        itself.
      </p>
      {data.orders.length === 0 ? (
        <Empty>No orders yet.</Empty>
      ) : (
        <div className="table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Learner</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Payment ID</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td>{shortDate(o.paidAt)}</td>
                  <td className="email-text">{o.email}</td>
                  <td>{o.item}</td>
                  <td>{formatMoney(o.amount, o.currency)}</td>
                  <td>{o.status === "paid" ? "Paid" : "Refunded"}</td>
                  <td className="email-text">{o.paymentId ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
