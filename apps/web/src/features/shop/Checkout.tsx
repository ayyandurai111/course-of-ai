import { useEffect, useState } from "react";
import type { Session } from "../../lib/auth";
import AuthForm from "../auth/AuthForm";
import {
  createOrder,
  getPublicPlans,
  getStatus,
  verifyPayment,
} from "../../lib/api";
import type { PublicPlan, RazorpayResult } from "../../lib/api";
import { formatMoney, periodLong } from "../../lib/money";
import { SITE_NAME } from "../../config/site";
import { CheckoutSkeleton } from "../../components/Skeleton";
import Icon from "../../components/Icon";

// Razorpay Checkout is a small script from Razorpay. It opens the payment box (cards, UPI, net banking).
type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { email: string };
  theme: { color: string };
  handler: (r: RazorpayResult) => void;
  modal: { ondismiss: () => void };
};
type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", cb: () => void) => void;
};
declare global {
  interface Window {
    Razorpay?: new (o: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(Boolean(window.Razorpay));
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

// /checkout/<plan id>: pay for a subscription plan. One payment opens every course of the plan for its period.
export default function Checkout({
  id,
  session,
}: {
  id: string;
  session: Session | null;
}) {
  const [plan, setPlan] = useState<PublicPlan | null>(null);
  const [owned, setOwned] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    getPublicPlans()
      .then((all) => {
        const found = all.find((p) => p.id === id);
        if (found) setPlan(found);
        else setError("That plan is not available.");
      })
      .catch((e: Error) => setError(e.message));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const signedIn = Boolean(session);
  useEffect(() => {
    if (!signedIn) return;
    getStatus()
      .then((s) =>
        setOwned(
          s.subscriptions.some(
            (x) => x.planId === id && !x.expired && !x.sharedBy,
          ),
        ),
      )
      .catch(() => {
        /* the server checks again when the order is made */
      });
  }, [id, signedIn]);

  if (!session)
    return (
      <main className="center">
        <h2>Log in to subscribe</h2>
        <p className="muted">
          Log in with Google first. You come back to this page after that.
        </p>
        <AuthForm />
      </main>
    );
  if (error && !plan)
    return (
      <main className="center">
        <p className="error">{error}</p>
        <p>
          <a href="/pricing">← See all plans</a>
        </p>
      </main>
    );
  if (!plan) return <CheckoutSkeleton />;
  if (owned)
    return (
      <main className="shop">
        <h1>You are already subscribed to {plan.name}</h1>
        <p>
          <a className="primary buy-btn" href="/dashboard">
            <Icon name="book" />
            Go to my courses
          </a>
        </p>
      </main>
    );

  const price = formatMoney(plan.priceCents, plan.currency);

  async function pay() {
    if (!plan || !session) return;
    setBusy(true);
    setError(null);
    try {
      // Say which price is on the screen. If it changed meanwhile, the server refuses instead of charging another amount.
      const order = await createOrder(plan.id, {
        amount: plan.priceCents,
        currency: plan.currency,
      });
      if (!(await loadRazorpay()) || !window.Razorpay)
        throw new Error(
          "The payment box could not open. Check your connection and try again.",
        );
      const box = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: SITE_NAME,
        description: `${order.planName} plan`,
        prefill: { email: order.email },
        theme: { color: "#22c55e" },
        // Razorpay says "paid". We do not believe the browser: the server checks the signature and asks Razorpay.
        handler: (r) => {
          setBusy(true);
          verifyPayment(r)
            .then((v) => {
              window.location.assign(
                `/payment/success?plan=${encodeURIComponent(v.planId)}${v.status === "pending" ? "&pending=1" : ""}`,
              );
            })
            .catch((e: Error) => {
              setBusy(false);
              setError(
                `${e.message} If money was taken from your account, your plan opens by itself in a few minutes. Check My purchases, or write to us.`,
              );
            });
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      // A failed attempt (wrong OTP, bank declined) leaves Razorpay's box open so the learner can try another
      // method inside it. Do not leave the page here: just say what happened. Closing the box ends the attempt.
      box.on("payment.failed", () => {
        setError(
          "That payment did not go through. You can try another card or UPI app in the payment box.",
        );
      });
      box.open();
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : "Something went wrong. Please try again.";
      setError(message);
      setBusy(false);
      // The price changed while this page was open: show the new price, so the next click pays what is on screen.
      if (/price changed/i.test(message)) void load();
    }
  }

  return (
    <main className="shop">
      <p>
        <a href="/pricing">← Back to the plans</a>
      </p>
      <h1>Checkout</h1>
      <div className="checkout-grid">
        <section className="checkout-course" aria-label="Plan">
          <h2>{plan.name}</h2>
          {plan.features.length > 0 && (
            <ul className="tick-list">
              {plan.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
          <h3 className="plan-sub">
            {plan.courses.length === 1
              ? "Includes 1 course"
              : `Includes ${plan.courses.length} courses`}
          </h3>
          <ul className="plan-courses-list">
            {plan.courses.map((c) => (
              <li key={c.id}>{c.title}</li>
            ))}
          </ul>
        </section>
        <section className="card order-box" aria-label="Order summary">
          <h2>Order summary</h2>
          <dl className="order-lines">
            <div>
              <dt>{plan.name} plan</dt>
              <dd>{price}</dd>
            </div>
            <div>
              <dt>Access for</dt>
              <dd>{periodLong(plan.durationMonths)}</dd>
            </div>
            <div>
              <dt>GST</dt>
              <dd>Not charged</dd>
            </div>
            <div className="total">
              <dt>You pay</dt>
              <dd>{price}</dd>
            </div>
          </dl>
          <label className="check-line">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span>
              I have read the{" "}
              <a href="/refund" target="_blank" rel="noreferrer">
                Refund Policy
              </a>{" "}
              and the{" "}
              <a href="/terms" target="_blank" rel="noreferrer">
                Terms of Use
              </a>
              . I understand that all sales are final.
            </span>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button
            className="primary buy-btn"
            onClick={pay}
            disabled={!agree || busy}
          >
            {busy ? (
              "Please wait…"
            ) : (
              <>
                <Icon name="lock" />
                {`Pay ${price}`}
              </>
            )}
          </button>
          <p className="muted small">
            Secure payment by Razorpay: cards, UPI and net banking. We never see
            your card details. The plan does not renew by itself.
          </p>
        </section>
      </div>
    </main>
  );
}
