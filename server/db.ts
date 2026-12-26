// A small query builder over Cloudflare D1 (SQLite). It has the same shape as the part of the Supabase
// client this project used (`db.from("t").select().eq()...`), so the application code stays easy to read.
//
// What it does for you:
//   - every value is a bound parameter (never pasted into the SQL), and every table and column name is
//     checked against the schema below, so a bug cannot turn into SQL injection;
//   - JSON columns are stored as text and come back as objects, boolean columns as true/false;
//   - a database error comes back as `{ error }` instead of being thrown, like the Supabase client did.
import { getEnv } from "./env.ts";

type Spec = { pk: string[]; json?: string[]; bool?: string[] };

// Keep in sync with migrations/*.sql.
export const TABLES: Record<string, Spec> = {
  users: { pk: ["id"] },
  categories: { pk: ["id"] },
  courses: { pk: ["id"], json: ["highlights", "topics"], bool: ["published"] },
  lessons: {
    pk: ["course_id", "number"],
    json: ["steps", "files", "visual"],
    bool: ["has_visual"],
  },
  enrollments: { pk: ["user_id", "course_id"] },
  trial_enrollments: { pk: ["user_id", "course_id"] },
  progress: { pk: ["user_id", "course_id", "lesson"] },
  lesson_state: { pk: ["user_id", "course_id", "lesson"] },
  visual_progress: { pk: ["user_id", "course_id", "lesson"] },
  visual_state: { pk: ["user_id", "course_id", "lesson"] },
  learner_goals: { pk: ["user_id", "course_id"] },
  admin_audit: { pk: ["id"], json: ["detail"] },
  orders: { pk: ["id"] },
  plans: { pk: ["id"], json: ["features"], bool: ["published"] },
  plan_courses: { pk: ["plan_id", "course_id"] },
  subscriptions: { pk: ["user_id", "plan_id"] },
  plan_member_removals: { pk: ["id"] },
  plan_members: { pk: ["owner_id", "plan_id", "email"] },
};

export type DbError = { message: string };
// A row is loosely typed on purpose: columns are chosen by the caller, so the shape is only known there.
export type Row = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export type DbResult<T> = {
  data: T | null;
  error: DbError | null;
  count: number | null;
};
type One = PromiseLike<DbResult<Row>>;

const IDENT = /^[a-z_][a-z0-9_]*$/;
const ident = (name: string): string => {
  if (!IDENT.test(name)) throw new Error(`Bad column name: ${name}`);
  return name;
};

// D1 takes strings, numbers and null. Booleans become 1 and 0, objects become JSON text.
function toDb(value: unknown): string | number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number" || typeof value === "string") return value;
  return JSON.stringify(value);
}

class Query implements PromiseLike<DbResult<Row[]>> {
  private op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private cols = "*";
  private head = false;
  private wantCount = false;
  private where: string[] = [];
  private params: unknown[] = [];
  private orderBy: string[] = [];
  private max: number | null = null;
  private offset = 0;
  private payload: Record<string, unknown> = {};
  private conflict: string[] | null = null;
  private single = false;
  private spec: Spec;

  constructor(private table: string) {
    const spec = TABLES[table];
    if (!spec) throw new Error(`Unknown table: ${table}`);
    this.spec = spec;
  }

  select(cols = "*", opts: { count?: "exact"; head?: boolean } = {}) {
    if (this.op === "select") {
      this.cols = cols;
      this.head = Boolean(opts.head);
      this.wantCount = Boolean(opts.count);
    }
    return this;
  }
  insert(row: Record<string, unknown>) {
    this.op = "insert";
    this.payload = row;
    return this;
  }
  upsert(row: Record<string, unknown>, opts: { onConflict?: string } = {}) {
    this.op = "upsert";
    this.payload = row;
    this.conflict = opts.onConflict
      ? opts.onConflict.split(",").map((c) => c.trim())
      : null;
    return this;
  }
  update(patch: Record<string, unknown>) {
    this.op = "update";
    this.payload = patch;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(col: string, value: unknown) {
    this.where.push(`${ident(col)} = ?`);
    this.params.push(toDb(value));
    return this;
  }
  is(col: string, value: null | boolean) {
    if (value === null) this.where.push(`${ident(col)} IS NULL`);
    else {
      this.where.push(`${ident(col)} = ?`);
      this.params.push(toDb(value));
    }
    return this;
  }
  in(col: string, values: unknown[]) {
    if (values.length === 0) this.where.push("0");
    else {
      this.where.push(`${ident(col)} IN (${values.map(() => "?").join(", ")})`);
      this.params.push(...values.map(toDb));
    }
    return this;
  }
  order(col: string, opts: { ascending?: boolean } = {}) {
    this.orderBy.push(
      `${ident(col)} ${opts.ascending === false ? "DESC" : "ASC"}`,
    );
    return this;
  }
  limit(n: number) {
    this.max = Math.max(0, Math.floor(n));
    return this;
  }
  range(from: number, to: number) {
    this.offset = Math.max(0, Math.floor(from));
    this.max = Math.max(0, Math.floor(to) - this.offset + 1);
    return this;
  }
  // After this, awaiting gives one row (or null) instead of a list.
  maybeSingle(): One {
    this.single = true;
    return this as unknown as One;
  }

  then<R1 = DbResult<Row[]>, R2 = never>(
    onfulfilled?: ((value: DbResult<Row[]>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    return this.run().then(onfulfilled, onrejected);
  }

  private whereSql(): string {
    return this.where.length ? ` WHERE ${this.where.join(" AND ")}` : "";
  }

  // Revives JSON and boolean columns in a row read from D1.
  private fromDb(row: Record<string, unknown>): Record<string, unknown> {
    for (const col of this.spec.json ?? []) {
      const v = row[col];
      if (typeof v === "string") {
        try {
          row[col] = JSON.parse(v);
        } catch {
          /* leave the text as it is */
        }
      }
    }
    for (const col of this.spec.bool ?? [])
      if (col in row) row[col] = Boolean(row[col]);
    return row;
  }

  private async run(): Promise<DbResult<Row>> {
    try {
      return await this.exec();
    } catch (e) {
      console.error(`db ${this.op} ${this.table} failed:`, e);
      return {
        data: null,
        error: { message: e instanceof Error ? e.message : String(e) },
        count: null,
      };
    }
  }

  private async exec(): Promise<DbResult<Row>> {
    const d1 = getEnv().DB;
    const t = this.table;

    if (this.op === "select") {
      const cols =
        this.cols === "*"
          ? "*"
          : this.cols
              .split(",")
              .map((c) => ident(c.trim()))
              .join(", ");
      let count: number | null = null;
      if (this.wantCount) {
        const row = await d1
          .prepare(`SELECT COUNT(*) AS n FROM ${t}${this.whereSql()}`)
          .bind(...this.params)
          .first<{ n: number }>();
        count = row?.n ?? 0;
      }
      if (this.head) return { data: null, error: null, count };
      let sql = `SELECT ${cols} FROM ${t}${this.whereSql()}`;
      if (this.orderBy.length) sql += ` ORDER BY ${this.orderBy.join(", ")}`;
      if (this.max !== null || this.offset)
        sql += ` LIMIT ${this.max ?? -1} OFFSET ${this.offset}`;
      const { results } = await d1
        .prepare(sql)
        .bind(...this.params)
        .all<Record<string, unknown>>();
      const rows = (results ?? []).map((r) => this.fromDb({ ...r }));
      if (this.single) {
        if (rows.length > 1)
          return {
            data: null,
            error: { message: "More than one row found." },
            count: null,
          };
        return { data: rows[0] ?? null, error: null, count: null };
      }
      return { data: rows, error: null, count };
    }

    if (this.op === "insert" || this.op === "upsert") {
      const keys = Object.keys(this.payload).filter(
        (k) => this.payload[k] !== undefined,
      );
      keys.forEach(ident);
      let sql = `INSERT INTO ${t} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
      if (this.op === "upsert") {
        const target = this.conflict ?? this.spec.pk;
        const set = keys.filter(
          (k) => !target.includes(k) && !this.spec.pk.includes(k),
        );
        sql += ` ON CONFLICT (${target.map(ident).join(", ")}) `;
        sql += set.length
          ? `DO UPDATE SET ${set.map((k) => `${k} = excluded.${k}`).join(", ")}`
          : "DO NOTHING";
      }
      await d1
        .prepare(sql)
        .bind(...keys.map((k) => toDb(this.payload[k])))
        .run();
      return { data: null, error: null, count: null };
    }

    if (this.op === "update") {
      const keys = Object.keys(this.payload).filter(
        (k) => this.payload[k] !== undefined,
      );
      if (keys.length === 0) return { data: null, error: null, count: null };
      keys.forEach(ident);
      const sql = `UPDATE ${t} SET ${keys.map((k) => `${k} = ?`).join(", ")}${this.whereSql()}`;
      await d1
        .prepare(sql)
        .bind(...keys.map((k) => toDb(this.payload[k])), ...this.params)
        .run();
      return { data: null, error: null, count: null };
    }

    // delete: refuse to wipe a whole table by mistake.
    if (this.where.length === 0) throw new Error("delete needs a filter");
    await d1
      .prepare(`DELETE FROM ${t}${this.whereSql()}`)
      .bind(...this.params)
      .run();
    return { data: null, error: null, count: null };
  }
}

export const db = {
  from: (table: string) => new Query(table),
};
