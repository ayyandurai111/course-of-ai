// A stand-in for Cloudflare's D1Database, backed by real SQLite (node:sqlite, Node 22+).
// Same calls as D1: prepare(sql).bind(...).all() / first() / run(). Foreign keys are on, like D1.
import { DatabaseSync } from "node:sqlite";

export function createD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  const statement = (sql, params = []) => ({
    bind: (...p) => statement(sql, p),
    async all() {
      return {
        results: sqlite
          .prepare(sql)
          .all(...params)
          .map((r) => ({ ...r })),
        success: true,
        meta: {},
      };
    },
    async first(column) {
      const row = sqlite.prepare(sql).get(...params);
      if (!row) return null;
      return column ? row[column] : { ...row };
    },
    async run() {
      const info = sqlite.prepare(sql).run(...params);
      return { success: true, meta: { changes: Number(info.changes) } };
    },
  });
  return {
    prepare: (sql) => statement(sql),
    exec: async (sql) => sqlite.exec(sql),
    // Like D1: the statements run in order, in one transaction.
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const s of statements) out.push(await s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
    sqlite,
  };
}
