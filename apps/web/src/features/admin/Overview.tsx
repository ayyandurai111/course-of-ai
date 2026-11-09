import type { AdminOverview, AttentionItem } from "../../lib/api";
import Chart from "./Chart";
import { Empty } from "./Notice";
import { ago, longDate } from "./format";

function AttentionList(props: {
  title: string;
  hint: string;
  total: number;
  items: AttentionItem[];
  empty: string;
  when: (i: AttentionItem) => string;
  onOpen: (userId: string) => void;
}) {
  return (
    <section className="card" aria-label={props.title}>
      <h2>{props.title}</h2>
      <p className="muted small">{props.hint}</p>
      {props.items.length === 0 ? (
        <Empty>{props.empty}</Empty>
      ) : (
        <ul className="attention">
          {props.items.map((i) => (
            <li key={`${i.userId}-${i.course}`}>
              <button className="link" onClick={() => props.onOpen(i.userId)}>
                {i.email}
              </button>
              <span className="muted small">
                {i.courseTitle} ·{" "}
                <span title={longDate(i.since)}>{props.when(i)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {props.total > props.items.length && (
        <p className="muted small">
          Showing {props.items.length} of {props.total}.
        </p>
      )}
    </section>
  );
}

export default function Overview({
  data,
  onOpen,
}: {
  data: AdminOverview;
  onOpen: (userId: string) => void;
}) {
  const k = data.kpis;
  const cards: [number | string, string][] = [
    [k.learners, "Learners"],
    [k.new7, "New in 7 days"],
    [k.new30, "New in 30 days"],
    [k.active7, "Active in 7 days"],
    [k.enrollments, "Enrollments"],
    [k.completions, "Course completions"],
    [`${k.avgProgress}%`, "Average progress"],
  ];
  return (
    <>
      {data.truncated && (
        <p className="notice err" role="alert">
          There are more than 10,000 accounts. Only the first 10,000 are counted
          here.
        </p>
      )}
      <div className="stats kpis">
        {cards.map(([value, label]) => (
          <div className="stat" key={label}>
            <strong>{value}</strong>
            {label}
          </div>
        ))}
      </div>

      <section className="card">
        <h2>Last 30 days</h2>
        <div className="chart-row">
          <Chart title="Sign-ups per day" data={data.signups} tone="pink" />
          <Chart
            title="Enrollments per day"
            data={data.enrollmentsDaily}
            tone="blue"
          />
        </div>
      </section>

      <div className="two-col">
        <AttentionList
          title="Enrolled but never started"
          hint="They have access but have not opened a lesson. Oldest first."
          total={data.neverStarted.total}
          items={data.neverStarted.items}
          empty="Everyone who enrolled has started."
          when={(i) => `enrolled ${ago(i.since)}`}
          onOpen={onOpen}
        />
        <AttentionList
          title="Quiet for 14+ days"
          hint="They started a course, did not finish it, and have not been active for two weeks."
          total={data.inactive.total}
          items={data.inactive.items}
          empty="Nobody has gone quiet."
          when={(i) => `last active ${ago(i.since)}`}
          onOpen={onOpen}
        />
      </div>
    </>
  );
}
