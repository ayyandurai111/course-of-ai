import { useEffect } from "react";
import { setPageMeta } from "../../lib/meta";
import {
  BUSINESS_NAME,
  BUSINESS_PLACE,
  CONTACT_EMAIL,
  SITE_NAME,
  SUPPORT_REPLY_TIME,
} from "../../config/site";

// The Contact / Support page. Payment companies and learners both expect a real way to reach you.
export default function Contact() {
  useEffect(() => {
    setPageMeta({
      title: "Contact and support",
      description: `Write to the ${SITE_NAME} team. We usually reply ${SUPPORT_REPLY_TIME}.`,
      path: "/contact",
    });
  }, []);
  return (
    <main className="page">
      <header className="page-head">
        <span className="tag">Support</span>
        <h1>Contact and support</h1>
        <p className="lead">We are a small team and we read every message.</p>
      </header>
      <div className="page-body cards">
        <section className="card">
          <h2>Email us</h2>
          <p>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <br />
            <span className="muted small">
              We usually reply {SUPPORT_REPLY_TIME}.
            </span>
          </p>
        </section>
        <section className="card">
          <h2>Who we are</h2>
          <p>
            {SITE_NAME} is run by {BUSINESS_NAME}, {BUSINESS_PLACE}.
          </p>
        </section>
        <section className="card wide">
          <h2>Help us help you faster</h2>
          <p>Write from the email address you signed up with, and add:</p>
          <ul>
            <li>The course name.</li>
            <li>
              For a payment problem: the date, the amount and the{" "}
              <strong>payment ID</strong> (it looks like pay_…). You can find it
              in <a href="/purchases">My purchases</a> or in your bank message.
            </li>
            <li>
              A short description of what went wrong, and a screenshot if you
              can.
            </li>
          </ul>
        </section>
        <section className="card wide">
          <h2>Common questions</h2>
          <p>
            Many answers are on the <a href="/faq">FAQ page</a>. For money
            questions, read the <a href="/refund">Refund Policy</a> first.
          </p>
        </section>
      </div>
    </main>
  );
}
