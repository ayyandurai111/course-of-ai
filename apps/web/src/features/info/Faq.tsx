import { useEffect, useState } from "react";
import { getPublicPlans } from "../../lib/api";
import type { PublicPlan } from "../../lib/api";
import { formatPlanPrice } from "../../lib/money";
import { PriceListSkeleton } from "../../components/Skeleton";
import { CONTACT_EMAIL, SITE_NAME } from "../../config/site";
import { setPageMeta } from "../../lib/meta";

const QA: [string, React.ReactNode][] = [
  [
    "How do I pay?",
    "Pick a plan on the Pricing page, log in with Google, and pay with a card, UPI or net banking. The payment is handled by Razorpay. We never see your card details.",
  ],
  [
    "Is it a monthly auto-debit?",
    "No. You pay for a plan once, and it gives you every course in it for the period you chose (1, 3, 6 or 12 months). It does not renew by itself. When it ends, you can subscribe again. Updates to the courses are included while your plan lasts.",
  ],
  ["Is GST added to the price?", "No. The price you see is the price you pay."],
  [
    "Can I get a refund?",
    <>
      No. All sales are final, because you get the digital lessons straight
      away. If you were charged twice, or paid and did not get your plan, we
      will fix it. See the <a href="/refund">Refund Policy</a>.
    </>,
  ],
  [
    "I paid but my plan did not open.",
    <>
      Wait a few minutes and look at <a href="/purchases">My purchases</a>. If
      it is still closed after an hour, write to{" "}
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your payment
      ID.
    </>,
  ],
  [
    "What do I need to start?",
    "A free Google account. For AI teaching, an AI app you can connect: Claude or ChatGPT are recommended, and other apps with MCP also work. AI Engineer lessons also need Python 3 to run code. Visual lessons need only your browser.",
  ],
  [
    "Do you charge for the AI app?",
    `No. You use your own AI app and its own plan. ${SITE_NAME} only provides the lessons and your progress.`,
  ],
];

// Prices and common questions in one place.
export default function Faq() {
  const [courses, setCourses] = useState<PublicPlan[] | null>(null);
  useEffect(() => {
    setPageMeta({
      title: "Pricing and FAQ",
      description: `Course prices, how to pay, and answers to common questions about ${SITE_NAME}.`,
      path: "/faq",
    });
  }, []);
  useEffect(() => {
    getPublicPlans()
      .then(setCourses)
      .catch(() => setCourses([]));
  }, []);

  return (
    <main className="page">
      <header className="page-head">
        <span className="tag">Help</span>
        <h1>Pricing and FAQ</h1>
      </header>
      <div className="page-body split">
        <section className="card">
          <h2>Plans and prices</h2>
          {!courses && <PriceListSkeleton />}
          {courses && courses.length === 0 && (
            <p className="muted">Plans are coming soon.</p>
          )}
          <ul className="price-list">
            {(courses ?? []).map((c) => (
              <li key={c.id}>
                <a href="/pricing">{c.name}</a>
                <strong>
                  {formatPlanPrice(c.priceCents, c.currency, c.durationMonths)}
                </strong>
              </li>
            ))}
          </ul>
          <p className="muted small">
            Each plan opens several courses. Prices are final. No GST is added.
          </p>
        </section>
        <section>
          <h2>Questions</h2>
          <div className="faq-list">
            {QA.map(([q, a]) => (
              <details className="faq-item" key={q}>
                <summary>{q}</summary>
                <p className="muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
