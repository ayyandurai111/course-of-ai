import { useEffect, useState } from "react";
import { getStatus } from "../../lib/api";
import { planFromSearch } from "./routes";
import { ResultSkeleton } from "../../components/Skeleton";
import Icon from "../../components/Icon";

// /payment/success: shown after the server has checked the payment. This page never unlocks anything
// by itself: it only asks the server whether the course is open, and waits a little if it is not yet.
export function PaymentSuccess() {
  const plan = planFromSearch(window.location.search);
  const [title, setTitle] = useState<string | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    let tries = 0;
    let stop = false;
    async function check() {
      try {
        const s = await getStatus();
        const sub = s.subscriptions.find(
          (x) => x.planId === plan && !x.sharedBy,
        );
        if (sub) setTitle(`${sub.planName} plan`);
        if (sub && !sub.expired) return setOpen(true);
      } catch {
        /* try again below */
      }
      if (stop) return;
      if (++tries >= 8) return setOpen(false);
      setTimeout(check, 2500);
    }
    check();
    return () => {
      stop = true;
    };
  }, [plan]);

  if (open === false)
    return (
      <main className="shop narrow">
        <h1>We are still confirming your payment</h1>
        <p>
          This can take a few minutes. Your plan opens by itself as soon as the
          bank confirms. Check <a href="/purchases">My purchases</a> in a little
          while. If it does not open within an hour, write to us from{" "}
          <a href="/contact">the Contact page</a> and add your payment ID.
        </p>
      </main>
    );
  return (
    <main className="shop narrow">
      <h1>{open ? "You are in!" : "Confirming your payment…"}</h1>
      {open === null && (
        <>
          <p className="muted" role="status">
            One moment. We are checking with the bank.
          </p>
          <ResultSkeleton />
        </>
      )}
      {open && (
        <>
          <p>
            Thank you. <strong>{title ?? "Your plan"}</strong> is now open:
            every course in it is on your dashboard. Your order is listed in{" "}
            <a href="/purchases">My purchases</a>.
          </p>
          <ol className="steps-list">
            <li>Open your dashboard and connect your AI app (one time).</li>
            <li>Tell your AI app “Start my course.”</li>
            <li>Think, try and fix, lesson by lesson.</li>
            <li>Or open the visual lessons and study with your team.</li>
          </ol>
          <p>
            <a className="primary buy-btn" href="/dashboard">
              <Icon name="book" />
              Go to my courses
            </a>
          </p>
        </>
      )}
    </main>
  );
}

// /payment/failed: the payment did not go through.
export function PaymentFailed() {
  const plan = planFromSearch(window.location.search);
  return (
    <main className="shop narrow">
      <h1>The payment did not go through</h1>
      <p>No problem. You have not got the plan yet, and you can try again.</p>
      <ul>
        <li>
          Check that your card, UPI app or bank has enough balance and is
          allowed for online payments.
        </li>
        <li>
          If money left your account, your bank usually returns it by itself in
          about 5 to 7 working days. If it does not, write to us with your
          payment ID.
        </li>
      </ul>
      <p className="hero-actions">
        {plan && (
          <a className="primary buy-btn" href={`/checkout/${plan}`}>
            <Icon name="refresh" />
            Try again
          </a>
        )}
        <a className="secondary buy-btn" href="/contact">
          <Icon name="mail" />
          Contact us
        </a>
      </p>
    </main>
  );
}
