import { useCallback, useEffect, useRef, useState } from "react";
import { exportLearners, getAdminLearners } from "../../lib/api";
import type { AdminCourse, LearnerFilters, LearnerList } from "../../lib/api";
import { Empty, ErrorBox, Loading, Notice } from "./Notice";
import type { Message } from "./Notice";
import { SORTS, ago, downloadText, longDate, shortDate } from "./format";
import Icon from "../../components/Icon";

const NO_FILTERS: LearnerFilters = {
  search: "",
  course: "",
  status: "",
  progress: "",
  sort: "joined",
  dir: "desc",
};

export default function Learners(props: {
  courses: AdminCourse[];
  version: number;
  onOpen: (userId: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const [filters, setFilters] = useState<LearnerFilters>(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LearnerList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const latest = useRef(0);

  // Wait for a short pause in typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) =>
        f.search === typed.trim() ? f : { ...f, search: typed.trim() },
      );
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [typed]);

  const load = useCallback(() => {
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    getAdminLearners(filters, page)
      .then((d) => id === latest.current && setData(d))
      .catch((e: Error) => id === latest.current && setError(e.message))
      .finally(() => id === latest.current && setLoading(false));
  }, [filters, page]);
  useEffect(load, [load, props.version]);

  const change = (patch: Partial<LearnerFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };
  const filtered =
    filters.search || filters.course || filters.status || filters.progress;

  async function exportCsv() {
    setExporting(true);
    setMessage(null);
    try {
      const r = await exportLearners(filters);
      downloadText(r.filename, r.csv);
      setMessage({
        kind: "ok",
        text: `Saved ${r.filename}: ${r.learners} learners, ${r.rows} rows.`,
      });
    } catch (e) {
      setMessage({ kind: "err", text: (e as Error).message });
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="card" aria-label="Learners">
      <div className="filters" role="search">
        <label className="grow">
          <span>Search by email</span>
          <input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="name@example.com"
            maxLength={100}
            autoComplete="off"
          />
        </label>
        <label>
          <span>Course</span>
          <select
            value={filters.course}
            onChange={(e) => change({ course: e.target.value })}
          >
            <option value="">All courses</option>
            {props.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Access</span>
          <select
            value={filters.status}
            onChange={(e) =>
              change({ status: e.target.value as LearnerFilters["status"] })
            }
          >
            <option value="">Any</option>
            <option value="active">Active</option>
            <option value="revoked">Revoked</option>
          </select>
        </label>
        <label>
          <span>Progress</span>
          <select
            value={filters.progress}
            onChange={(e) =>
              change({ progress: e.target.value as LearnerFilters["progress"] })
            }
          >
            <option value="">Any</option>
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="finished">Finished</option>
          </select>
        </label>
        <label>
          <span>Sort</span>
          <select
            value={`${filters.sort}:${filters.dir}`}
            onChange={(e) => {
              const [sort, dir] = e.target.value.split(":") as [
                LearnerFilters["sort"],
                LearnerFilters["dir"],
              ];
              change({ sort, dir });
            }}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="list-bar">
        <span className="muted small" role="status">
          {data
            ? `${data.total} learner${data.total === 1 ? "" : "s"}${filtered ? " match" : ""}`
            : " "}
        </span>
        <span className="list-actions">
          {filtered && (
            <button
              className="small-btn"
              onClick={() => {
                setTyped("");
                setFilters(NO_FILTERS);
                setPage(1);
              }}
            >
              Clear filters
            </button>
          )}
          <button
            className="small-btn"
            onClick={exportCsv}
            disabled={exporting || !data}
          >
            <Icon name="download" />
            {exporting ? "Preparing…" : "Download CSV"}
          </button>
        </span>
      </div>
      <Notice message={message} />

      {error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : !data ? (
        <Loading kind="table" />
      ) : data.learners.length === 0 ? (
        <Empty>
          {filtered ? "No learners match these filters." : "No learners yet."}
        </Empty>
      ) : (
        <div
          className={`table-wrap learner-list${loading ? " busy" : ""}`}
          aria-busy={loading}
        >
          <table className="stack">
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Joined</th>
                <th scope="col">Last active</th>
                <th scope="col">Progress</th>
                <th scope="col">Courses</th>
              </tr>
            </thead>
            <tbody>
              {data.learners.map((l) => (
                <tr key={l.id}>
                  <td data-label="Email" className="email-cell">
                    <button
                      className="link email-text"
                      onClick={() => props.onOpen(l.id)}
                    >
                      {l.email}
                    </button>
                  </td>
                  <td data-label="Joined" title={longDate(l.joinedAt)}>
                    {shortDate(l.joinedAt)}
                  </td>
                  <td data-label="Last active" title={longDate(l.lastActive)}>
                    {ago(l.lastActive)}
                  </td>
                  <td data-label="Progress">
                    {l.status === "none" ? "—" : `${l.percent}%`}
                  </td>
                  <td data-label="Courses">
                    {l.courses.length === 0
                      ? "none"
                      : l.courses.map((c) => (
                          <span key={c.id} className={`course-tag ${c.status}`}>
                            {c.title}
                            {c.status === "revoked" && " (revoked)"}
                          </span>
                        ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button
            className="small-btn"
            disabled={data.page <= 1 || loading}
            onClick={() => setPage(data.page - 1)}
          >
            Previous
          </button>
          <span className="muted small">
            Page {data.page} of {data.pages}
          </span>
          <button
            className="small-btn"
            disabled={data.page >= data.pages || loading}
            onClick={() => setPage(data.page + 1)}
          >
            Next
          </button>
        </nav>
      )}
      {data?.truncated && (
        <p className="muted small">
          More than 10,000 accounts exist. Only the first 10,000 are listed.
        </p>
      )}
    </section>
  );
}
