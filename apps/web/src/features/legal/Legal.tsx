import { useEffect } from "react";
import { setPageMeta } from "../../lib/meta";
import { CONTACT_EMAIL, LEGAL_UPDATED, SITE_NAME } from "../../config/site";

export type LegalPage = "privacy" | "terms" | "refund";

// The two legal pages live at /privacy and /terms. Anyone can read them, logged in or not.
export function legalPageFor(path: string): LegalPage | null {
  const p = path.replace(/\/+$/, "");
  return p === "/privacy"
    ? "privacy"
    : p === "/terms"
      ? "terms"
      : p === "/refund"
        ? "refund"
        : null;
}

type Section = { title: string; body: React.ReactNode };

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const PRIVACY: Section[] = [
  {
    title: "What we collect",
    body: (
      <>
        <p>We keep only what we need to run the courses:</p>
        <ul>
          <li>
            Your email address, name and profile picture, from the Google
            account you use to sign in.
          </li>
          <li>
            Sign-in records: your IP address and browser or app type, used to
            keep you signed in and to stop abuse.
          </li>
          <li>Which AI apps you allowed to connect to your account.</li>
          <li>
            The date you created your account and the date you last signed in.
          </li>
          <li>
            Which courses you joined, which lessons you finished, and where you
            stopped.
          </li>
          <li>
            Your answers to lesson questions, and the work profile or goal you
            give your AI teacher.
          </li>
          <li>
            In the Office Work courses, your job role, one weekly task and the AI
            app you use.
          </li>
          <li>
            Your answers to lesson questions and your short report of what
            happened when you ran the code, which your AI app sends to us. For
            exercises we record only the length of your work, not its text.
          </li>
        </ul>
        <p>
          We do not ask for your password. Google handles the sign in, and we
          never see your Google password.
        </p>
      </>
    ),
  },
  {
    title: "What we do not see",
    body: (
      <p>
        You talk to your AI app (for example Claude or ChatGPT), not to us. Your
        chats with that app go to the company that makes it, under its own
        privacy rules. {SITE_NAME} receives only what the app sends to our
        lesson tools (listed above), not your whole conversation. Do not put
        passwords, keys or private work data into your answers. The lesson code
        runs on your own computer.
      </p>
    ),
  },
  {
    title: "How we use it",
    body: (
      <ul>
        <li>To log you in and show your courses and progress.</li>
        <li>To let your AI teacher continue where you stopped.</li>
        <li>
          To let the people who run {SITE_NAME} see how learners are doing and
          fix problems.
        </li>
      </ul>
    ),
  },
  {
    title: "Who else handles your data",
    body: (
      <>
        <p>We use a few services to run the site. They process data for us:</p>
        <ul>
          <li>Google, to sign you in.</li>
          <li>
            Cloudflare, to host the website and keep your course progress.
          </li>
          <li>Razorpay, to take payments for paid courses.</li>
          <li>
            The AI app you connect (for example Claude or ChatGPT), which
            receives your courses, progress and saved goal or work profile when
            you ask it to teach you.
          </li>
        </ul>
        <p>
          We do not sell your data. We do not show ads. We do not share it for
          marketing.
        </p>
      </>
    ),
  },
  {
    title: "Cookies and local storage",
    body: (
      <p>
        We use your browser’s storage only to keep you signed in. We do not use
        advertising or tracking cookies.
      </p>
    ),
  },
  {
    title: "Payments",
    body: (
      <p>
        When you subscribe to a plan, the payment is handled by Razorpay. They
        collect your card, UPI or bank details. We never see or store them. We
        keep a record of each payment (the plan, the amount, the date and the
        payment ID) so we can give you a receipt and answer problems.
      </p>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <p>
        We keep your data while your account is open. When you ask us to delete
        your account, we delete your email, your enrollments and your progress
        within 7 days. We may keep payment records for as long as the law asks
        us to for accounts and tax.
      </p>
    ),
  },
  {
    title: "Your choices",
    body: (
      <p>
        You can ask to see, fix or delete your data at any time. Write to {mail}{" "}
        from the email you signed up with. We will answer in a reasonable time.
      </p>
    ),
  },
  {
    title: "Children",
    body: (
      <p>
        {SITE_NAME} is for people who are old enough to have their own Google
        account and to agree to these rules where they live. If you think a
        child gave us their data, write to {mail} and we will delete it.
      </p>
    ),
  },
  {
    title: "Changes",
    body: (
      <p>
        If we change this page, we will change the date at the top. For big
        changes we will also say so on the website.
      </p>
    ),
  },
  {
    title: "Contact",
    body: <p>Questions about your data? Write to {mail}.</p>,
  },
];

const TERMS: Section[] = [
  {
    title: "Using " + SITE_NAME,
    body: (
      <p>
        By signing in you agree to these terms. If you do not agree, please do
        not use the site. You must give true information and keep your account
        to yourself.
      </p>
    ),
  },
  {
    title: "What you get",
    body: (
      <p>
        You get access to your courses, taught by the AI app you connect. The
        first two lessons of every published course are free. The other lessons
        need a subscription plan that includes the course. The price is shown
        before you pay. Payments are not refundable, as explained in the{" "}
        <a href="/refund">Refund Policy</a>.
      </p>
    ),
  },
  {
    title: "Your account",
    body: (
      <ul>
        <li>You are responsible for what happens under your account.</li>
        <li>
          Do not share your account or try to get into other people’s accounts.
        </li>
        <li>
          You pay for your own AI app and any other tool you choose to use. We
          do not.
        </li>
      </ul>
    ),
  },
  {
    title: "What you must not do",
    body: (
      <ul>
        <li>Break the law or use the site to harm others.</li>
        <li>
          Try to break, overload or get around the security of the site or the
          MCP server.
        </li>
        <li>Copy the courses to sell or share them in bulk, or scrape them.</li>
      </ul>
    ),
  },
  {
    title: "Course content",
    body: (
      <p>
        The courses, lessons and code samples belong to {SITE_NAME} and its
        authors. You may use them to learn and to build your own projects. What
        you build with your teacher is yours.
      </p>
    ),
  },
  {
    title: "AI can be wrong",
    body: (
      <p>
        Your teacher is an AI. It can make mistakes, and it can be out of date.
        Check important things before you rely on them. Code from a lesson is
        given as it is. Read it before you run it, and do not run it with data
        or accounts you cannot afford to lose.
      </p>
    ),
  },
  {
    title: "No promises",
    body: (
      <p>
        We try hard, but the site and courses are provided “as they are”. We do
        not promise they will always work, be free of errors, or give you a
        certain result. To the extent the law allows, we are not responsible for
        losses that come from using the site.
      </p>
    ),
  },
  {
    title: "Ending your account",
    body: (
      <p>
        You can stop at any time and ask us to delete your account (write to{" "}
        {mail}). We may suspend an account that breaks these terms.
      </p>
    ),
  },
  {
    title: "Changes",
    body: (
      <p>
        We may update these terms. The date at the top shows the last change. If
        you keep using the site after a change, you accept the new terms.
      </p>
    ),
  },
  { title: "Contact", body: <p>Questions? Write to {mail}.</p> },
];

const REFUND: Section[] = [
  {
    title: "No refunds",
    body: (
      <p>
        All sales are final. When you pay for a plan, you get the digital
        lessons straight away, so we do not give refunds or take cancellations
        after payment. Please read what the plan includes carefully before you
        subscribe.
      </p>
    ),
  },
  {
    title: "What we will fix",
    body: (
      <>
        <p>
          “No refunds” does not mean we ignore real problems. Write to us if:
        </p>
        <ul>
          <li>You were charged more than once for the same course.</li>
          <li>
            You paid, but your course did not open. We will give you access or
            return your money.
          </li>
          <li>
            You were charged for a different course than the one you chose.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Failed payments",
    body: (
      <p>
        If money left your bank but the payment shows as failed, your bank or
        payment provider usually returns it by itself in about 5 to 7 working
        days. If it does not, write to us with your payment ID.
      </p>
    ),
  },
  {
    title: "Prices",
    body: <p>The price you see is the price you pay. No GST is added.</p>,
  },
  {
    title: "How to reach us",
    body: (
      <p>
        Write to {mail} from the email you signed up with. Please add the course
        name, the date, and your payment ID. We reply in a reasonable time.
      </p>
    ),
  },
  {
    title: "Changes",
    body: (
      <p>
        If we change this policy, the new text applies to purchases made after
        the date at the top. Earlier purchases keep the policy that was shown
        when you paid.
      </p>
    ),
  },
];

const COPY: Record<
  LegalPage,
  { title: string; intro: string; sections: Section[] }
> = {
  privacy: {
    title: "Privacy Policy",
    intro: `This page explains what ${SITE_NAME} collects about you, why, and what you can do about it. We keep it short and plain on purpose.`,
    sections: PRIVACY,
  },
  refund: {
    title: "Refund Policy",
    intro: `This page explains what happens to your money when you subscribe to a plan on ${SITE_NAME}. Please read it before you pay.`,
    sections: REFUND,
  },
  terms: {
    title: "Terms of Use",
    intro: `These are the rules for using ${SITE_NAME}. Please read them once. They are short.`,
    sections: TERMS,
  },
};

const OTHERS: { page: LegalPage; href: string; label: string }[] = [
  { page: "privacy", href: "/privacy", label: "Privacy Policy" },
  { page: "terms", href: "/terms", label: "Terms of Use" },
  { page: "refund", href: "/refund", label: "Refund Policy" },
];

export default function Legal({ page }: { page: LegalPage }) {
  const c = COPY[page];
  useEffect(() => {
    setPageMeta({ title: c.title, description: c.intro, path: `/${page}` });
    window.scrollTo(0, 0);
  }, [c.title, c.intro, page]);

  return (
    <main className="page">
      <div className="page-body doc">
        <header className="doc-head">
          <span className="tag">Legal</span>
          <h1>{c.title}</h1>
          <p className="muted small">Last updated: {LEGAL_UPDATED}</p>
          <p className="lead">{c.intro}</p>
          <p className="small doc-links">
            {OTHERS.filter((o) => o.page !== page).map((o) => (
              <a key={o.page} href={o.href}>
                {o.label}
              </a>
            ))}
          </p>
        </header>
        <div className="legal">
          {c.sections.map((s, i) => (
            <section className="card" key={s.title}>
              <h2>
                {i + 1}. {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

// Small links shown at the bottom of every page.
export function LegalLinks() {
  return (
    <nav className="legal-links muted small" aria-label="Legal">
      <span>
        © {new Date().getFullYear()} {SITE_NAME}
      </span>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Use</a>
      <a href="/refund">Refund Policy</a>
      <a href="/faq">Pricing and FAQ</a>
      <a href="/contact">Contact</a>
    </nav>
  );
}
