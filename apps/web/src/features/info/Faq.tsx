import { useEffect, useState } from "react";
import { getPublicCourses } from "../../lib/api";
import type { PublicCourse } from "../../lib/api";
import { formatMoney } from "../../lib/money";
import { PriceListSkeleton } from "../../components/Skeleton";
import { CONTACT_EMAIL, SITE_NAME } from "../../config/site";
import { setPageMeta } from "../../lib/meta";

const QA: [string, React.ReactNode][] = [
  [
    "How do I pay?",
    "Click Buy on a course, log in with Google, and pay with a card, UPI or net banking. The payment is handled by Razorpay. We never see your card details.",
  ],
  [
    "Is it a one-time payment?",
    "Yes. You pay once for a course. Updates to that course are included.",
  ],
  ["Is GST added to the price?", "No. The price you see is the price you pay."],
  [
    "Can I get a refund?",
    <>
      No. All sales are final, because you get the digital lessons straight
      away. If you were charged twice, or paid and did not get your course, we
      will fix it. See the <a href="/refund">Refund Policy</a>.
    </>,
  ],
  [
    "I paid but my course did not open.",
    <>
      Wait a few minutes and look at <a href="/purchases">My purchases</a>. If
      it is still closed after an hour, write to{" "}
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your payment
      ID.
    </>,
  ],
  [
    "Where is my receipt?",
    <>
      In <a href="/purchases">My purchases</a>. Open a receipt and choose Print
      or save as PDF.
    </>,
  ],
  [
    "What do I need to start?",
    "A free Google account, an AI app you can connect (Claude Code, GitHub Copilot, OpenAI Codex, Cursor or Google Antigravity), and a computer to run the lesson code.",
  ],
  [
    "Do you charge for the AI app?",
    `No. You use your own AI app and its own plan. ${SITE_NAME} only provides the lessons and your progress.`,
  ],
];

// Prices and common questions in one place.
export default function Faq() {
  const [courses, setCourses] = useState<PublicCourse[] | null>(null);
  useEffect(() => {
    setPageMeta({
      title: "Pricing and FAQ",
      description: `Course prices, how to pay, and answers to common questions about ${SITE_NAME}.`,
      path: "/faq",
    });
  }, []);
  useEffect(() => {
    getPublicCourses()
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
          <h2>Courses and prices</h2>
          {!courses && <PriceListSkeleton />}
          {courses && courses.length === 0 && (
            <p className="muted">New courses are coming soon.</p>
          )}
          <ul className="price-list">
            {(courses ?? []).map((c) => (
              <li key={c.id}>
                <a href={`/courses/${c.id}`}>{c.title}</a>
                <strong>
                  {c.price_cents > 0
                    ? formatMoney(c.price_cents, c.currency)
                    : "Free"}
                </strong>
              </li>
            ))}
          </ul>
          <p className="muted small">Prices are final. No GST is added.</p>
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
