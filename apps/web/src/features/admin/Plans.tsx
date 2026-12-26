import { useCallback, useEffect, useState } from "react";
import {
  deletePlan,
  getAdminPlans,
  savePlan,
  setPlanPublished,
} from "../../lib/api";
import type { AdminPlan, AdminPlans, PlanDraft } from "../../lib/api";
import {
  PERIODS,
  formatMoney,
  formatPlanPrice,
  isBigChange,
  parsePrice,
  periodLong,
  priceInput,
} from "../../lib/money";
import ConfirmDialog from "./ConfirmDialog";
import { Empty, ErrorBox, Loading, Notice } from "./Notice";
import type { Message } from "./Notice";
import Icon from "../../components/Icon";

type Ask = {
  title: string;
  message: string;
  label: string;
  danger?: boolean;
  run: () => Promise<void>;
};

const MAX_FEATURES = 12;
const FEATURE_MAX = 120;

// The form that makes a plan or changes one. Name, features, courses, price and period: nothing else.
function PlanForm({
  data,
  plan,
  onSaved,
  onCancel,
  tell,
  ask,
}: {
  data: AdminPlans;
  plan: AdminPlan | null; // null = a new plan
  onSaved: () => void;
  onCancel: () => void;
  tell: (m: Message) => void;
  ask: (a: Ask) => void;
}) {
  const [name, setName] = useState(plan?.name ?? "");
  const [features, setFeatures] = useState((plan?.features ?? []).join("\n"));
  const [courseIds, setCourseIds] = useState<string[]>(plan?.courseIds ?? []);
  const [price, setPrice] = useState(plan ? priceInput(plan.priceCents) : "");
  const [currency, setCurrency] = useState(plan?.currency ?? "INR");
  const [months, setMonths] = useState(plan?.durationMonths ?? 1);
  const [published, setPublished] = useState(plan?.published ?? false);
  const [seats, setSeats] = useState(String(plan?.seats ?? 1));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const cents = parsePrice(price);
  const lines = features
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const allIds = data.courses.map((c) => c.id);

  function toggle(id: string) {
    setCourseIds((cur) =>
      cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id],
    );
  }

  // The first thing wrong with the form, in plain words (or null when it can be saved).
  function check(): string | null {
    if (!name.trim()) return "Give the plan a name.";
    if (cents === null || cents < 100)
      return "Type the price as a number, like 499. The lowest price is 1.";
    if (lines.length > MAX_FEATURES)
      return `Up to ${MAX_FEATURES} features, one per line.`;
    if (lines.some((l) => l.length > FEATURE_MAX))
      return `Each feature can be up to ${FEATURE_MAX} characters.`;
    if (courseIds.length === 0) return "Choose at least one course.";
    if (!/^\d+$/.test(seats) || Number(seats) < 1 || Number(seats) > 100)
      return "Accounts must be a number from 1 to 100.";
    return null;
  }

  async function save(confirm: boolean) {
    const wrong = check();
    setProblem(wrong);
    if (wrong || cents === null) return;
    const draft: PlanDraft = {
      ...(plan ? { id: plan.id } : {}),
      name: name.trim(),
      features: lines,
      courseIds,
      priceCents: cents,
      currency,
      durationMonths: months,
      seats: Number(seats),
      ...(plan ? {} : { published }),
    };
    setBusy(true);
    try {
      const r = await savePlan(draft, confirm);
      tell({
        kind: "ok",
        text: plan
          ? r.unchanged
            ? `${draft.name}: nothing changed.`
            : `${draft.name} is saved.`
          : `${draft.name} is created${published ? " and on sale" : ". It is not on sale yet: press Put on sale when you are ready"}.`,
      });
      onSaved();
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const wrong = check();
    setProblem(wrong);
    if (wrong || cents === null) return;
    if (
      plan &&
      isBigChange(
        { priceCents: plan.priceCents, currency: plan.currency },
        { priceCents: cents, currency },
      )
    ) {
      ask({
        title: "Big price change",
        message: `${plan.name}: the price goes from ${formatMoney(plan.priceCents, plan.currency)} to ${formatMoney(cents, currency)}. Is that right?`,
        label: "Yes, save it",
        run: () => save(true),
      });
      return;
    }
    void save(false);
  }

  const coursesChanged =
    plan !== null &&
    (courseIds.length !== plan.courseIds.length ||
      courseIds.some((c) => !plan.courseIds.includes(c)));

  return (
    <form
      className="card plan-form"
      onSubmit={onSubmit}
      aria-label={plan ? `Edit ${plan.name}` : "New plan"}
      noValidate
    >
      <h2>{plan ? `Edit ${plan.name}` : "New plan"}</h2>

      <label className="plan-field">
        <span className="plan-label">Plan name</span>
        <input
          value={name}
          maxLength={60}
          placeholder="Example: Pro"
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <div className="plan-field">
        <span className="plan-label">Price and period</span>
        <div className="plan-price-row">
          <label>
            <span className="sr-only">Price</span>
            <input
              inputMode="decimal"
              className="price-input"
              value={price}
              placeholder="499"
              onChange={(e) => setPrice(e.target.value)}
              aria-invalid={price !== "" && (cents === null || cents < 100)}
            />
          </label>
          <label>
            <span className="sr-only">Currency</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {data.currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <span className="muted">for</span>
          <div className="seg" role="radiogroup" aria-label="Access period">
            {PERIODS.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={months === m}
                className={`seg-btn ${months === m ? "on" : ""}`}
                onClick={() => setMonths(m)}
              >
                {periodLong(m)}
              </button>
            ))}
          </div>
        </div>
        <span className="muted small">
          Enter the price as the learner pays it (499 means 499 rupees if the
          currency is INR). A new payment gives the learner every course of this
          plan for the period you choose here. No GST is added.
        </span>
      </div>

      <label className="plan-field">
        <span className="plan-label">Accounts</span>
        <input
          inputMode="numeric"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
        />
        <span className="muted small">
          How many people one payment covers, the buyer included. 1 means a
          single-person plan.
        </span>
      </label>

      <label className="plan-field">
        <span className="plan-label">
          Features <span className="muted">(one per line)</span>
        </span>
        <textarea
          rows={5}
          value={features}
          placeholder={
            "Every course in this plan\nAI teacher for each lesson\nNew lessons included"
          }
          onChange={(e) => setFeatures(e.target.value)}
        />
        <span className="muted small">
          Shown as a tick list on the pricing page. {lines.length} of{" "}
          {MAX_FEATURES}.
        </span>
      </label>

      <fieldset className="plan-field plan-courses">
        <legend className="plan-label">Courses in this plan</legend>
        {data.courses.length === 0 ? (
          <Empty>No courses yet. Add one with npm run courses:push.</Empty>
        ) : (
          <>
            <div className="plan-course-tools">
              <button
                type="button"
                className="small-btn"
                onClick={() => setCourseIds(allIds)}
              >
                Select all
              </button>
              <button
                type="button"
                className="small-btn"
                onClick={() => setCourseIds([])}
              >
                Clear
              </button>
              <span className="muted small">
                {courseIds.length} of {allIds.length} selected
              </span>
            </div>
            <ul className="plan-course-list">
              {data.courses.map((c) => (
                <li key={c.id}>
                  <label className="check-line">
                    <input
                      type="checkbox"
                      checked={courseIds.includes(c.id)}
                      onChange={() => toggle(c.id)}
                    />
                    <span>
                      {c.title}
                      {!c.published && (
                        <span className="muted small"> (not published)</span>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        {plan && plan.subscribers > 0 && coursesChanged && (
          <p className="muted small">
            {plan.subscribers} learner{plan.subscribers === 1 ? " is" : "s are"}{" "}
            subscribed right now. A change in the courses applies to them at
            once.
          </p>
        )}
      </fieldset>

      {!plan && (
        <label className="check-line">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          <span>Put this plan on sale now</span>
        </label>
      )}

      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      <div className="actions left">
        <button className="primary" type="submit" disabled={busy}>
          <Icon name="check" />
          {busy ? "Saving…" : plan ? "Save changes" : "Create plan"}
        </button>
        <button
          className="secondary"
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function PlanCard({
  data,
  plan,
  busy,
  onEdit,
  onPublish,
  onDelete,
}: {
  data: AdminPlans;
  plan: AdminPlan;
  busy: boolean;
  onEdit: () => void;
  onPublish: () => void;
  onDelete: () => void;
}) {
  const title = new Map(data.courses.map((c) => [c.id, c.title]));
  return (
    <section className="card plan-card" aria-label={plan.name}>
      <div className="course-head">
        <h2>{plan.name}</h2>
        <span className={`state-pill ${plan.published ? "live" : "draft"}`}>
          {plan.published ? "On sale" : "Not on sale"}
        </span>
      </div>
      <p className="plan-price">
        {formatPlanPrice(plan.priceCents, plan.currency, plan.durationMonths)}
        <span className="muted small">
          {" "}
          · {plan.subscribers} subscriber{plan.subscribers === 1 ? "" : "s"}
        </span>
      </p>
      {plan.features.length > 0 && (
        <ul className="tick-list">
          {plan.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      <p className="muted small">
        <strong>Courses ({plan.courseIds.length}):</strong>{" "}
        {plan.courseIds.map((id) => title.get(id) ?? id).join(", ") || "none"}
      </p>
      <div className="actions left">
        <button className="secondary" onClick={onEdit} disabled={busy}>
          <Icon name="edit" />
          Edit
        </button>
        <button
          className={plan.published ? "secondary" : "primary"}
          onClick={onPublish}
          disabled={busy}
        >
          <Icon name={plan.published ? "eyeOff" : "upload"} />
          {plan.published ? "Take off sale" : "Put on sale"}
        </button>
        <button
          className="secondary"
          onClick={onDelete}
          disabled={busy || plan.everSubscribed > 0}
          title={
            plan.everSubscribed > 0
              ? "Learners have subscribed to this plan, so it cannot be deleted. Take it off sale instead."
              : undefined
          }
        >
          <Icon name="trash" />
          Delete
        </button>
      </div>
      {plan.everSubscribed > 0 && (
        <p className="muted small">
          Taking a plan off sale hides it from new buyers. Learners who are
          already subscribed keep it until their period ends.
        </p>
      )}
    </section>
  );
}

export default function Plans({
  version,
  onChanged,
}: {
  version: number;
  onChanged: () => void;
}) {
  const [data, setData] = useState<AdminPlans | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<Message>(null);
  // "new" = the form for a new plan, a plan id = editing that plan, null = just the list.
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [asking, setAsking] = useState<Ask | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getAdminPlans()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load, version]);

  const tell = (m: Message) => {
    setMessage(m);
    if (m?.kind === "ok") {
      setEditing(null);
      load();
      onChanged();
    }
  };

  async function run(id: string, okText: string, fn: () => Promise<unknown>) {
    setBusy(id);
    setMessage(null);
    try {
      await fn();
      tell({ kind: "ok", text: okText });
    } catch (e) {
      setMessage({ kind: "err", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function confirmAsk() {
    if (!asking) return;
    setBusy("ask");
    await asking.run();
    setBusy(null);
    setAsking(null);
  }

  if (error && !data) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Loading kind="plans" />;

  return (
    <>
      <Notice message={message} />
      <section className="card" aria-label="Subscription plans">
        <h2>Subscription plans</h2>
        <p className="muted small">
          Learners do not buy single courses. They subscribe to a plan, and the
          plan opens every course you choose for it. Give each plan a name, its
          features, a price and the courses it covers. Only plans that are on
          sale appear on the pricing page. Lessons 1 and 2 of every published
          course stay free for everyone.
        </p>
        {editing !== "new" && (
          <div className="actions left">
            <button
              className="primary"
              onClick={() => {
                setMessage(null);
                setEditing("new");
              }}
            >
              <Icon name="plus" />
              New plan
            </button>
          </div>
        )}
      </section>

      {editing === "new" && (
        <PlanForm
          data={data}
          plan={null}
          onSaved={() => undefined}
          onCancel={() => setEditing(null)}
          tell={tell}
          ask={setAsking}
        />
      )}

      {data.plans.length === 0 && editing !== "new" && (
        <Empty>No plans yet. Press New plan to make the first one.</Empty>
      )}

      {data.plans.map((p) =>
        editing === p.id ? (
          <PlanForm
            key={`${p.id}:edit`}
            data={data}
            plan={p}
            onSaved={() => undefined}
            onCancel={() => setEditing(null)}
            tell={tell}
            ask={setAsking}
          />
        ) : (
          <PlanCard
            key={p.id}
            data={data}
            plan={p}
            busy={busy === p.id}
            onEdit={() => {
              setMessage(null);
              setEditing(p.id);
            }}
            onPublish={() => {
              if (p.published)
                setAsking({
                  title: "Take this plan off sale?",
                  message: `“${p.name}” will disappear from the pricing page, so nobody new can buy it. Learners who are already subscribed keep it.`,
                  label: "Take off sale",
                  run: () =>
                    run(p.id, `${p.name} is off sale.`, () =>
                      setPlanPublished(p.id, false),
                    ),
                });
              else
                void run(p.id, `${p.name} is on sale.`, () =>
                  setPlanPublished(p.id, true),
                );
            }}
            onDelete={() =>
              setAsking({
                title: "Delete this plan?",
                message: `“${p.name}” will be deleted for good. Nobody has subscribed to it yet.`,
                label: "Delete plan",
                danger: true,
                run: () =>
                  run(p.id, `${p.name} is deleted.`, () => deletePlan(p.id)),
              })
            }
          />
        ),
      )}

      {asking && (
        <ConfirmDialog
          title={asking.title}
          message={asking.message}
          confirmLabel={asking.label}
          danger={asking.danger}
          busy={busy === "ask"}
          onConfirm={confirmAsk}
          onCancel={() => busy !== "ask" && setAsking(null)}
        />
      )}
    </>
  );
}
