// A small in-memory stand-in for the D1 query layer (server/db.ts), used by the function tests.
// It enforces the same rules the real tables have (primary keys, foreign keys, check constraints,
// unknown columns), so wrong column names and constraint mistakes show up as errors, like they
// would on the real database. The real SQL (schema, triggers, query builder) is tested against
// real SQLite in d1.test.mjs.

const SCHEMA = {
  // The learners. Stored in the `users` Map of MemDb (tests add accounts there), exposed as a table.
  users: {
    cols: ["id", "email", "email_verified", "created_at", "last_sign_in_at"],
    pk: ["id"],
  },
  categories: { cols: ["id", "name", "sort", "created_at"], pk: ["id"] },
  courses: {
    cols: [
      "id",
      "title",
      "description",
      "category",
      "highlights",
      "published",
      "sort",
      "created_at",
      "topics",
      "updated_at",
      "last_change",
    ],
    pk: ["id"],
  },
  lessons: {
    cols: [
      "course_id",
      "number",
      "title",
      "header",
      "steps",
      "files",
      "created_at",
      "content_updated_at",
      // migration 0011: the visual lesson (has_visual is computed by the real database; this stand-in does not fill it)
      "visual",
      "has_visual",
    ],
    pk: ["course_id", "number"],
  },
  enrollments: {
    cols: [
      "user_id",
      "course_id",
      "status",
      "source",
      "payment_id",
      "created_at",
      "expires_at",
    ],
    pk: ["user_id", "course_id"],
  },
  // Migration 0006: a learner joined the free trial of a course (no full access).
  trial_enrollments: {
    cols: ["user_id", "course_id", "created_at"],
    pk: ["user_id", "course_id"],
  },
  progress: {
    cols: ["user_id", "course_id", "lesson", "done_at"],
    pk: ["user_id", "course_id", "lesson"],
  },
  learner_goals: {
    cols: ["user_id", "course_id", "goal", "updated_at"],
    pk: ["user_id", "course_id"],
  },
  // migration 0011: the learner's quiz result in a visual lesson
  visual_progress: {
    cols: ["user_id", "course_id", "lesson", "score", "total", "updated_at"],
    pk: ["user_id", "course_id", "lesson"],
  },
  // migration 0014: where the learner stopped in a visual lesson
  visual_state: {
    cols: [
      "user_id",
      "course_id",
      "lesson",
      "step",
      "max_step",
      "total_steps",
      "updated_at",
    ],
    pk: ["user_id", "course_id", "lesson"],
  },
  lesson_state: {
    cols: [
      "user_id",
      "course_id",
      "lesson",
      "last_step",
      "total_steps",
      "updated_at",
      // migration 0009: the lesson locks
      "phase",
      "phase_at",
      "max_step",
      // migration 0010: the understanding question was handed out
      "asked_at",
      "check_answer",
      "run_report",
    ],
    pk: ["user_id", "course_id", "lesson"],
  },
  admin_audit: {
    cols: [
      "id",
      "admin_email",
      "action",
      "target_user",
      "course_id",
      "detail",
      "created_at",
    ],
    pk: ["id"],
  },
  orders: {
    cols: [
      "id",
      "user_id",
      "course_id",
      "plan_id",
      "amount",
      "currency",
      "status",
      "provider_order_id",
      "payment_id",
      "country",
      "created_at",
      "paid_at",
    ],
    pk: ["id"],
  },
  // Migration 0012: subscription plans. A plan covers many courses; a learner subscribes to a plan.
  plans: {
    cols: [
      "id",
      "name",
      "features",
      "price_cents",
      "currency",
      "duration_months",
      "seats",
      "published",
      "sort",
      "created_at",
      "updated_at",
    ],
    pk: ["id"],
  },
  plan_courses: {
    cols: ["plan_id", "course_id"],
    pk: ["plan_id", "course_id"],
  },
  plan_member_removals: {
    cols: ["id", "owner_id", "plan_id", "removed_at"],
    pk: ["id"],
  },
  plan_members: {
    cols: ["owner_id", "plan_id", "email", "created_at"],
    pk: ["owner_id", "plan_id", "email"],
  },
  subscriptions: {
    cols: [
      "user_id",
      "plan_id",
      "status",
      "source",
      "payment_id",
      "created_at",
      "expires_at",
    ],
    pk: ["user_id", "plan_id"],
  },
};
const DEFAULTS = {
  categories: () => ({ sort: 0, created_at: new Date().toISOString() }),
  courses: () => ({
    description: "",
    category: "developer",
    highlights: [],
    topics: [],
    updated_at: null,
    last_change: null,
    published: false,
    sort: 0,
    created_at: new Date().toISOString(),
  }),
  enrollments: () => ({
    status: "active",
    source: "free",
    payment_id: null,
    expires_at: null,
    created_at: new Date().toISOString(),
  }),
  trial_enrollments: () => ({ created_at: new Date().toISOString() }),
  progress: () => ({ done_at: new Date().toISOString() }),
  lessons: () => ({
    created_at: new Date().toISOString(),
    content_updated_at: new Date().toISOString(),
  }),
  learner_goals: () => ({ updated_at: new Date().toISOString() }),
  lesson_state: () => ({
    last_step: 1,
    total_steps: 1,
    updated_at: new Date().toISOString(),
    phase: "explain",
    phase_at: null,
    max_step: 1,
    asked_at: null,
    check_answer: null,
    run_report: null,
  }),
  plans: () => ({
    features: [],
    duration_months: 1,
    seats: 1,
    published: false,
    sort: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }),
  subscriptions: () => ({
    status: "active",
    source: "razorpay",
    payment_id: null,
    created_at: new Date().toISOString(),
  }),
  orders: () => ({
    id: globalThis.crypto.randomUUID(),
    status: "created",
    course_id: null,
    plan_id: null,
    payment_id: null,
    country: null,
    paid_at: null,
    created_at: new Date().toISOString(),
  }),
  admin_audit: () => ({
    id: globalThis.crypto.randomUUID(),
    target_user: null,
    course_id: null,
    detail: {},
    created_at: new Date().toISOString(),
  }),
};

// Mirrors the lessons_track_change trigger (migration 0012): only a real content change moves content_updated_at.
function applyLessonTrigger(old, next) {
  const same = ["title", "header", "steps", "files"].every(
    (k) => JSON.stringify(old[k]) === JSON.stringify(next[k]),
  );
  next.created_at = old.created_at;
  next.content_updated_at = same
    ? old.content_updated_at
    : new Date().toISOString();
}

export class MemDb {
  constructor() {
    this.tables = Object.fromEntries(
      Object.keys(SCHEMA)
        .filter((t) => t !== "users")
        .map((t) => [t, []]),
    );
    this.users = new Map(); // id -> { id, email, password, created_at, last_sign_in_at }

    this.tokens = new Map(); // token -> user id
    this.queryLog = [];
    // Tests can set { table, op } to make that kind of query fail, like a database outage would.
    this.failOn = null;
  }

  // `users` is a live view of the Map (not enumerable, so reset() and structuredClone leave it alone).
  // Tests may swap the whole tables object, so the view is attached whenever it is set.
  get tables() {
    return this._tables;
  }
  set tables(value) {
    if (!Object.getOwnPropertyDescriptor(value, "users"))
      Object.defineProperty(value, "users", {
        get: () => [...this.users.values()],
        enumerable: false,
      });
    this._tables = value;
  }

  reset() {
    for (const t of Object.keys(this.tables)) this.tables[t] = [];
    this.users.clear();
    this.tokens.clear();
    this.failOn = null;
  }

  // ---- constraint checks ----
  checkRow(table, row, isUpdate = false) {
    const s = SCHEMA[table];
    if (table === "users") {
      if (!isUpdate && (!row.id || !row.email))
        return "null value in column of relation users violates not-null constraint";
      return Object.keys(row).find((k) => !s.cols.includes(k))
        ? "unknown column"
        : null;
    }
    for (const k of Object.keys(row))
      if (!s.cols.includes(k))
        return `column "${k}" of relation "${table}" does not exist`;
    const need = {
      courses: ["id", "title"],
      lessons: ["course_id", "number", "title", "header", "steps", "files"],
      enrollments: ["user_id", "course_id"],
      trial_enrollments: ["user_id", "course_id"],
      progress: ["user_id", "course_id", "lesson"],
      visual_progress: ["user_id", "course_id", "lesson"],
      lesson_state: ["user_id", "course_id", "lesson"],
      visual_state: ["user_id", "course_id", "lesson"],
      learner_goals: ["user_id", "course_id", "goal"],
      admin_audit: ["admin_email", "action"],
      orders: ["user_id", "amount", "currency", "provider_order_id"],
      plans: ["id", "name", "price_cents", "currency"],
      plan_courses: ["plan_id", "course_id"],
      subscriptions: ["user_id", "plan_id", "expires_at"],
    }[table];
    if (!isUpdate)
      for (const k of need)
        if (row[k] === undefined || row[k] === null)
          return `null value in column "${k}" of relation "${table}" violates not-null constraint`;
    const fk = (t, cond) => this.tables[t].some(cond);
    if (table === "lessons" && !fk("courses", (c) => c.id === row.course_id))
      return "violates foreign key constraint lessons_course_id_fkey";
    if (
      table === "enrollments" &&
      !fk("courses", (c) => c.id === row.course_id)
    )
      return "violates foreign key constraint enrollments_course_id_fkey";
    if (table === "enrollments" && !this.users.has(row.user_id))
      return "violates foreign key constraint enrollments_user_id_fkey";
    if (
      table === "trial_enrollments" &&
      !fk("courses", (c) => c.id === row.course_id)
    )
      return "violates foreign key constraint trial_enrollments_course_id_fkey";
    if (table === "trial_enrollments" && !this.users.has(row.user_id))
      return "violates foreign key constraint trial_enrollments_user_id_fkey";
    if (
      table === "progress" &&
      !fk(
        "lessons",
        (l) => l.course_id === row.course_id && l.number === row.lesson,
      )
    )
      return "violates foreign key constraint progress_course_lesson_fkey";
    if (
      table === "lesson_state" &&
      !fk(
        "lessons",
        (l) => l.course_id === row.course_id && l.number === row.lesson,
      )
    )
      return "violates foreign key constraint lesson_state_course_id_lesson_fkey";
    if (
      table === "learner_goals" &&
      !fk("courses", (c) => c.id === row.course_id)
    )
      return "violates foreign key constraint learner_goals_course_id_fkey";
    if (table === "learner_goals" && !this.users.has(row.user_id))
      return "violates foreign key constraint learner_goals_user_id_fkey";
    if (table === "plans") {
      if (
        !Number.isInteger(row.price_cents) ||
        row.price_cents < 100 ||
        row.price_cents > 10000000
      )
        return "violates check constraint plans_price_cents_check";
      if (!/^[a-z]{3}$/.test(row.currency))
        return "violates check constraint plans_currency_check";
      if (![1, 3, 6, 12].includes(row.duration_months))
        return "violates check constraint plans_duration_months_check";
      if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(row.id))
        return "violates check constraint plans_id_check";
    }
    if (table === "plan_courses") {
      if (!fk("plans", (p) => p.id === row.plan_id))
        return "violates foreign key constraint plan_courses_plan_id_fkey";
      if (!fk("courses", (c) => c.id === row.course_id))
        return "violates foreign key constraint plan_courses_course_id_fkey";
    }
    if (table === "subscriptions") {
      if (!fk("plans", (p) => p.id === row.plan_id))
        return "violates foreign key constraint subscriptions_plan_id_fkey";
      if (!this.users.has(row.user_id))
        return "violates foreign key constraint subscriptions_user_id_fkey";
    }
    if (table === "orders" && !row.course_id && !row.plan_id)
      return "violates check constraint orders_check";
    if (
      table === "lesson_state" &&
      !["explain", "understood", "coded", "verified"].includes(row.phase)
    )
      return "violates check constraint lesson_state_phase_check";
    if (table === "enrollments" && !["active", "revoked"].includes(row.status))
      return "violates check constraint";
    if (
      table === "enrollments" &&
      !["free", "stripe", "razorpay", "manual"].includes(row.source)
    )
      return "violates check constraint enrollments_source_check";
    if (
      table === "admin_audit" &&
      ![
        "grant",
        "revoke",
        "restore",
        "publish",
        "unpublish",
        "price",
        "duration",
        "plan",
      ].includes(row.action)
    )
      return "violates check constraint admin_audit_action_check";
    return null;
  }
  findByPk(table, row) {
    return this.tables[table].find((r) =>
      SCHEMA[table].pk.every((k) => r[k] === row[k]),
    );
  }
  // No table has a unique rule beyond its primary key (api_keys is gone).
  uniqueViolation() {
    return null;
  }

  from(table) {
    if (!SCHEMA[table]) throw new Error(`relation "${table}" does not exist`);
    return new Query(this, table);
  }
}

class Query {
  constructor(db, table) {
    Object.assign(this, {
      db,
      table,
      op: "select",
      cols: "*",
      opts: {},
      filters: [],
      orderBy: [],
      rangeFrom: null,
      rangeTo: null,
      max: null,
      payload: null,
      conflict: null,
      single: false,
    });
  }
  select(cols = "*", opts = {}) {
    if (this.op === "select") {
      this.cols = cols;
      this.opts = opts;
    }
    return this;
  }
  insert(row) {
    this.op = "insert";
    this.payload = row;
    return this;
  }
  upsert(row, opts = {}) {
    this.op = "upsert";
    this.payload = row;
    this.conflict = opts.onConflict;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  range(from, to) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }
  limit(n) {
    this.max = n;
    return this;
  }
  update(patch) {
    this.op = "update";
    this.payload = patch;
    return this;
  }
  eq(col, val) {
    this.filters.push((r) => r[col] === val);
    this.checkCol(col);
    return this;
  }
  in(col, vals) {
    this.filters.push((r) => vals.includes(r[col]));
    this.checkCol(col);
    return this;
  }
  is(col, val) {
    this.filters.push((r) => (val === null ? r[col] == null : r[col] === val));
    this.checkCol(col);
    return this;
  }
  order(col, o = {}) {
    this.orderBy.push({ col, asc: o.ascending !== false });
    this.checkCol(col);
    return this;
  }
  maybeSingle() {
    this.single = true;
    return this;
  }
  checkCol(col) {
    if (!SCHEMA[this.table].cols.includes(col)) this.badCol = col;
  }
  then(res, rej) {
    return Promise.resolve(this.run()).then(res, rej);
  }

  run() {
    const { db, table } = this;
    const fail = (message) => ({ data: null, error: { message }, count: null });
    db.queryLog.push(`${this.op} ${table}`);
    if (db.failOn && db.failOn.table === table && db.failOn.op === this.op)
      return fail("simulated database failure");
    if (this.badCol)
      return fail(`column ${table}.${this.badCol} does not exist`);
    const match = () =>
      db.tables[table].filter((r) => this.filters.every((f) => f(r)));

    if (this.op === "select") {
      let cols =
        this.cols === "*"
          ? SCHEMA[table].cols
          : this.cols.split(",").map((c) => c.trim());
      for (const c of cols)
        if (!SCHEMA[table].cols.includes(c))
          return fail(`column ${table}.${c} does not exist`);
      let rows = match();
      if (this.orderBy.length)
        rows = [...rows].sort((a, b) => {
          for (const { col, asc } of this.orderBy) {
            if (a[col] === b[col]) continue;
            return (a[col] > b[col] ? 1 : -1) * (asc ? 1 : -1);
          }
          return 0;
        });
      const count = rows.length;
      if (this.rangeFrom !== null)
        rows = rows.slice(this.rangeFrom, this.rangeTo + 1);
      if (this.max !== null) rows = rows.slice(0, this.max);
      if (this.opts.head)
        return {
          data: null,
          error: null,
          count: this.opts.count ? count : null,
        };
      rows = rows.map((r) =>
        Object.fromEntries(cols.map((c) => [c, structuredClone(r[c])])),
      );
      if (this.single) {
        if (rows.length > 1)
          return fail("JSON object requested, multiple (or no) rows returned");
        return { data: rows[0] ?? null, error: null, count: null };
      }
      return { data: rows, error: null, count: this.opts.count ? count : null };
    }

    if (table === "users" && (this.op === "insert" || this.op === "upsert")) {
      const bad = db.checkRow(table, this.payload);
      if (bad) return fail(bad);
      const existing = db.users.get(this.payload.id);
      if (existing && this.op === "insert")
        return fail(
          "duplicate key value violates unique constraint users_pkey",
        );
      db.users.set(this.payload.id, {
        ...(existing ?? {
          created_at: new Date().toISOString(),
          last_sign_in_at: null,
        }),
        ...structuredClone(this.payload),
      });
      return { data: null, error: null, count: null };
    }

    if (this.op === "insert" || this.op === "upsert") {
      const row = {
        ...(DEFAULTS[table]?.() ?? {}),
        ...structuredClone(this.payload),
      };
      const bad = db.checkRow(table, row);
      if (bad) return fail(bad);
      const existing = db.findByPk(table, row);
      if (existing) {
        if (this.op === "insert")
          return fail(
            `duplicate key value violates unique constraint ${table}_pkey`,
          );
        const merged = { ...existing, ...structuredClone(this.payload) };
        const u = db.uniqueViolation(table, merged, existing);
        if (u) return fail(u);
        if (table === "lessons") applyLessonTrigger(existing, merged);
        Object.assign(existing, merged);
      } else {
        const u = db.uniqueViolation(table, row, null);
        if (u) return fail(u);
        db.tables[table].push(row);
      }
      return { data: null, error: null, count: null };
    }

    if (this.op === "update") {
      // Check the row as it would look after the update (like Postgres does).
      const unknown = Object.keys(this.payload).find(
        (k) => !SCHEMA[table].cols.includes(k),
      );
      if (unknown)
        return fail(
          `column "${unknown}" of relation "${table}" does not exist`,
        );
      const rows = match();
      for (const r of rows) {
        const merged = { ...r, ...structuredClone(this.payload) };
        const bad =
          db.checkRow(table, merged) ?? db.uniqueViolation(table, merged, r);
        if (bad) return fail(bad);
      }
      for (const r of rows) Object.assign(r, structuredClone(this.payload));
      return { data: null, error: null, count: null };
    }
    if (this.op === "delete") {
      const rows = match();
      db.tables[table] = db.tables[table].filter((r) => !rows.includes(r));
      return { data: null, error: null, count: null };
    }
    return fail("unsupported");
  }
}
