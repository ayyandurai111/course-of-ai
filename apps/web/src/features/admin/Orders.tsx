import { useCallback, useEffect, useState } from "react";
import {
  getAdminOrders,
  removeCountryPrice,
  setCountryPrice,
  setDuration,
  setPrice,
} from "../../lib/api";
import type { AdminOrders, CountryPrice } from "../../lib/api";
import { countryName } from "../../lib/countries";
import {
  CURRENCIES,
  formatMoney,
  isBigChange,
  parsePrice,
  priceInput,
} from "../../lib/money";
import { shortDate } from "./format";
import ConfirmDialog from "./ConfirmDialog";
import { Empty, ErrorBox, Loading, Notice } from "./Notice";
import type { Message } from "./Notice";

type Course = AdminOrders["courses"][number];
type Ask = { title: string; message: string; run: () => Promise<void> };
type Tell = (m: Message) => void;
type Confirm = (ask: Ask) => void;

// One price box: a number and a currency. Used for the default price and for every country price.
function PriceFields(props: {
  label: string;
  price: string;
  currency: string;
  onPrice: (v: string) => void;
  onCurrency: (v: string) => void;
  invalid: boolean;
}) {
  return (
    <>
      <label>
        <span className="sr-only">Price: {props.label}</span>
        <input
          inputMode="decimal"
          value={props.price}
          onChange={(e) => props.onPrice(e.target.value)}
          aria-invalid={props.invalid}
          className="price-input"
        />
      </label>
      <label>
        <span className="sr-only">Currency: {props.label}</span>
        <select
          value={props.currency}
          onChange={(e) => props.onCurrency(e.target.value)}
        >
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    </>
  );
}

const money = (p: { priceCents: number; currency: string }) =>
  formatMoney(p.priceCents, p.currency);
const hint = (cents: number | null, free: boolean) =>
  cents === null
    ? "Type a number, like 499."
    : cents > 0 && cents < 100
      ? free
        ? "The lowest price is 1. Use 0 for free."
        : "The lowest price is 1."
      : cents === 0 && !free
        ? "A country price cannot be free. Remove it instead."
        : null;

// A price for one country that already exists: change it or remove it.
function CountryRow({
  course,
  row,
  tell,
  ask,
}: {
  course: Course;
  row: CountryPrice;
  tell: Tell;
  ask: Confirm;
}) {
  const [price, setPriceText] = useState(priceInput(row.priceCents));
  const [currency, setCurrency] = useState(row.currency.toUpperCase());
  const [busy, setBusy] = useState(false);
  const cents = parsePrice(price);
  const problem = hint(cents, false);
  const changed =
    cents !== row.priceCents || currency !== row.currency.toUpperCase();
  const name = countryName(row.country);

  async function save(confirm: boolean) {
    if (cents === null || problem) return;
    setBusy(true);
    try {
      await setCountryPrice(course.id, row.country, cents, currency, confirm);
      tell({
        kind: "ok",
        text: `${course.title}: price for ${name} is now ${formatMoney(cents, currency)}.`,
      });
    } catch (e) {
      tell({ kind: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }
  function onSave() {
    if (cents === null || problem) return;
    if (isBigChange(row, { priceCents: cents, currency }))
      ask({
        title: "Big price change",
        message: `${course.title}, ${name}: the price goes from ${money(row)} to ${formatMoney(cents, currency)}. Is that right?`,
        run: () => save(true),
      });
    else void save(false);
  }
  function onRemove() {
    ask({
      title: `Remove the price for ${name}?`,
      message: `${course.title}: visitors from ${name} will pay the default price again.`,
      run: async () => {
        try {
          await removeCountryPrice(course.id, row.country);
          tell({
            kind: "ok",
            text: `${course.title}: ${name} now pays the default price.`,
          });
        } catch (e) {
          tell({ kind: "err", text: (e as Error).message });
        }
      },
    });
  }

  return (
    <li className="price-row">
      <span className="price-title">{name}</span>
      <PriceFields
        label={`${course.title}, ${name}`}
        price={price}
        currency={currency}
        onPrice={setPriceText}
        onCurrency={setCurrency}
        invalid={Boolean(problem)}
      />
      <button
        className="small-btn"
        onClick={onSave}
        disabled={busy || !changed || Boolean(problem)}
      >
        {busy ? "Saving…" : "Save"}
      </button>
      <button
        className="small-btn"
        onClick={onRemove}
        disabled={busy}
        aria-label={`Remove the price for ${name}`}
      >
        Remove
      </button>
      {problem && <span className="error small">{problem}</span>}
    </li>
  );
}

// Every course has exactly two prices: India pays in rupees (INR), every other country pays in US dollars (USD).
// USD is the course's default price; India is a country price for "IN". The server picks the right one from the
// visitor's country (see server/pricing.ts), so the learner never chooses.
const INDIA = "IN";

function FixedPriceRow(props: {
  title: string;
  hintText: string;
  symbol: string;
  currency: "INR" | "USD";
  saved: { priceCents: number; currency: string } | null;
  allowFree: boolean;
  course: Course;
  onSave: (cents: number, confirm: boolean) => Promise<void>;
  onRemove?: () => void;
  ask: Confirm;
}) {
  const { saved, currency, allowFree } = props;
  const [price, setPriceText] = useState(
    saved ? priceInput(saved.priceCents) : "",
  );
  const [busy, setBusy] = useState(false);
  const cents = parsePrice(price);
  const problem = price === "" && !saved ? null : hint(cents, allowFree);
  const savedCurrency = saved?.currency.toUpperCase();
  const changed =
    cents !== (saved?.priceCents ?? null) ||
    (saved !== null && savedCurrency !== currency);
  const ready = cents !== null && !problem && changed;

  async function run(confirm: boolean) {
    if (cents === null) return;
    setBusy(true);
    try {
      await props.onSave(cents, confirm);
    } finally {
      setBusy(false);
    }
  }
  function onSave() {
    if (!ready || cents === null) return;
    const prev = saved
      ? { priceCents: saved.priceCents, currency: saved.currency }
      : null;
    if (prev && isBigChange(prev, { priceCents: cents, currency }))
      props.ask({
        title: "Big price change",
        message: `${props.course.title}, ${props.title}: the price goes from ${money(prev)} to ${formatMoney(cents, currency)}. Is that right?`,
        run: () => run(true),
      });
    else void run(false);
  }

  return (
    <div className="price-row">
      <span className="price-title">
        {props.title}
        <span className="muted small"> {props.hintText}</span>
      </span>
      <label>
        <span className="sr-only">
          Price in {currency}: {props.course.title}, {props.title}
        </span>
        <span className="price-symbol" aria-hidden="true">
          {props.symbol}
        </span>
        <input
          inputMode="decimal"
          value={price}
          placeholder={saved ? undefined : "Not set"}
          onChange={(e) => setPriceText(e.target.value)}
          aria-invalid={Boolean(problem)}
          className="price-input"
        />
      </label>
      <span className="price-currency">{currency}</span>
      <button className="small-btn" onClick={onSave} disabled={busy || !ready}>
        {busy ? "Saving…" : "Save"}
      </button>
      {props.onRemove && saved && (
        <button className="small-btn" onClick={props.onRemove} disabled={busy}>
          Remove
        </button>
      )}
      {problem && <span className="error small">{problem}</span>}
      {saved && savedCurrency !== currency && (
        <span className="muted small">
          Saved now in {savedCurrency}. Saving changes it to {currency}.
        </span>
      )}
    </div>
  );
}

// How long a learner keeps the course after getting it. Only two choices. It applies to new enrollments:
// learners who already have the course keep the end date they were given.
function DurationRow({
  course,
  report,
}: {
  course: Course;
  report: (okText: string, fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  async function choose(months: 6 | 12) {
    if (months === course.durationMonths) return;
    setBusy(true);
    try {
      await report(
        `${course.title}: new enrollments now get ${months === 6 ? "6 months" : "1 year"} of access.`,
        () => setDuration(course.id, months),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset className="duration-set" disabled={busy}>
      <legend>Access period</legend>
      <div
        className="seg"
        role="radiogroup"
        aria-label={`${course.title} access period`}
      >
        {([6, 12] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={course.durationMonths === m}
            className={`seg-btn ${course.durationMonths === m ? "on" : ""}`}
            onClick={() => choose(m)}
          >
            {m === 6 ? "6 months" : "1 year"}
          </button>
        ))}
      </div>
      <span className="muted small">
        How long a learner keeps this course after buying or enrolling. It
        applies to new enrollments only: learners who already have it keep their
        end date. When the time is up the course turns off on the website and in
        their AI app, and they can buy it again.
      </span>
    </fieldset>
  );
}

function CoursePrices({
  course,
  ready,
  tell,
  ask,
}: {
  course: Course;
  ready: boolean;
  tell: Tell;
  ask: Confirm;
}) {
  const india = course.countryPrices.find((p) => p.country === INDIA) ?? null;
  // Country prices from before the two-price setup (any country other than India): kept visible so nothing hides.
  const others = course.countryPrices.filter((p) => p.country !== INDIA);

  const report = async (okText: string, fn: () => Promise<unknown>) => {
    try {
      await fn();
      tell({ kind: "ok", text: okText });
    } catch (e) {
      tell({ kind: "err", text: (e as Error).message });
    }
  };

  return (
    <li className="price-course">
      <h3>
        {course.title}{" "}
        {!course.published && (
          <span className="muted small">(not published)</span>
        )}
      </h3>
      <FixedPriceRow
        key={`in:${india?.priceCents ?? "none"}:${india?.currency ?? ""}`}
        title="India"
        hintText="pays in rupees"
        symbol="₹"
        currency="INR"
        saved={india}
        allowFree={false}
        course={course}
        ask={ask}
        onSave={(cents, confirm) =>
          report(
            `${course.title}: India now pays ${formatMoney(cents, "INR")}.`,
            () => setCountryPrice(course.id, INDIA, cents, "INR", confirm),
          )
        }
        onRemove={() =>
          ask({
            title: "Remove the India price?",
            message: `${course.title}: visitors from India will pay the dollar price again.`,
            run: () =>
              report(`${course.title}: India now pays the dollar price.`, () =>
                removeCountryPrice(course.id, INDIA),
              ),
          })
        }
      />
      <FixedPriceRow
        key={`usd:${course.priceCents}:${course.currency}`}
        title="All other countries"
        hintText="pay in US dollars"
        symbol="$"
        currency="USD"
        saved={{ priceCents: course.priceCents, currency: course.currency }}
        allowFree
        course={course}
        ask={ask}
        onSave={(cents, confirm) =>
          report(
            `${course.title}: ${cents === 0 ? "now free for everyone outside India" : `other countries now pay ${formatMoney(cents, "USD")}`}.`,
            () => setPrice(course.id, cents, "USD", confirm),
          )
        }
      />
      <DurationRow course={course} report={report} />
      {ready && others.length > 0 && (
        <>
          <p className="muted small">
            Older single-country prices (not part of the India / dollar setup).
            Remove them to use the dollar price in those countries.
          </p>
          <ul
            className="price-rows country-rows"
            aria-label={`Other country prices for ${course.title}`}
          >
            {others.map((row) => (
              <CountryRow
                key={`${row.country}:${row.priceCents}:${row.currency}`}
                course={course}
                row={row}
                tell={tell}
                ask={ask}
              />
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

export default function Orders({ version }: { version: number }) {
  const [data, setData] = useState<AdminOrders | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [asking, setAsking] = useState<Ask | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    getAdminOrders()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load, version]);

  const tell: Tell = (m) => {
    setMessage(m);
    if (m?.kind === "ok") load();
  };

  async function confirmAsk() {
    if (!asking) return;
    setBusy(true);
    await asking.run();
    setBusy(false);
    setAsking(null);
  }

  if (error && !data) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Loading kind="table" />;

  const totals = Object.entries(data.totals);
  return (
    <>
      <Notice message={message} />
      <section className="card" aria-label="Course prices">
        <h2>Course prices</h2>
        <p className="muted small">
          Every course has two prices. Visitors from India pay in rupees (₹,
          INR). Visitors from every other country pay in US dollars ($, USD).
          Enter the price as the learner pays it (499 means ₹499, 19.99 means
          $19.99). The country is the one Cloudflare sees for the visitor, so
          nobody can choose a cheaper one. If a course has no India price, India
          pays the dollar price. 0 on the dollar price makes the course free
          outside India. No GST is added.
        </p>
        {!data.countryPricesReady && (
          <p className="notice err" role="alert">
            Country prices are not set up yet. Run{" "}
            <code>npm run db:migrate</code>, then reload this page.
          </p>
        )}
        <ul className="price-rows price-courses">
          {data.courses.map((c) => (
            <CoursePrices
              key={`${c.id}:${c.priceCents}:${c.currency}`}
              course={c}
              ready={data.countryPricesReady}
              tell={tell}
              ask={setAsking}
            />
          ))}
        </ul>
      </section>

      <section className="card" aria-label="Orders">
        <h2>Orders</h2>
        <p className="muted small">
          {totals.length === 0
            ? "No payments yet"
            : `Money received (not counting refunds): ${totals.map(([cur, n]) => formatMoney(n, cur)).join(" + ")}`}
          . To refund a payment, use the Razorpay dashboard. The course closes
          by itself.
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
                  <th>Course</th>
                  <th>Amount</th>
                  <th>Country</th>
                  <th>Status</th>
                  <th>Payment ID</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td>{shortDate(o.paidAt)}</td>
                    <td className="email-text">{o.email}</td>
                    <td>{o.courseTitle}</td>
                    <td>{formatMoney(o.amount, o.currency)}</td>
                    <td>{o.country ? countryName(o.country) : "—"}</td>
                    <td>{o.status === "paid" ? "Paid" : "Refunded"}</td>
                    <td className="email-text">{o.paymentId ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {asking && (
        <ConfirmDialog
          title={asking.title}
          message={asking.message}
          confirmLabel="Yes, save it"
          busy={busy}
          onConfirm={confirmAsk}
          onCancel={() => !busy && setAsking(null)}
        />
      )}
    </>
  );
}
