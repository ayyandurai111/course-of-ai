// Reads every course in ./courses and uploads it to your Cloudflare D1 database.
// Run it again any time you add a course or change a lesson.
//
//   Preview only (no network, no login):       npm run courses:check
//   Upload to Cloudflare (needs `npx wrangler login` once):   npm run courses:push
//   Upload to the local test database:          npm run courses:push -- --local
//   Only write the SQL (build/courses-sql/):    npm run courses:sql
//
// Content layout: see docs/ADDING_A_COURSE.md
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { loadEnv, repoRoot } from "./lib/env.mjs";
import { readCourses, printSummary } from "./lib/read-courses.mjs";
import { writeSqlFiles } from "./lib/sql.mjs";

loadEnv();

const courses = readCourses(join(repoRoot, "courses"));
printSummary(courses);

const outRoot = join(repoRoot, "build", "courses-sql");
// Writing the SQL also checks every statement fits D1's size limit, so --dry-run catches a too-big lesson.
try {
  writeSqlFiles(courses, outRoot);
} catch (e) {
  console.error("\n" + e.message);
  process.exit(1);
}

if (process.argv.includes("--sql")) {
  console.log("\nWrote SQL files to build/courses-sql/ (all.sql has everything).");
  process.exit(0);
}

if (process.argv.includes("--dry-run")) {
  console.log("\nDry run: nothing was uploaded.");
  process.exit(0);
}

const local = process.argv.includes("--local");
const name = "DB"; // the binding name in wrangler.toml
console.log(`\nUploading to ${local ? "the LOCAL" : "the Cloudflare"} D1 database (binding ${name}) ...`);
const r = spawnSync(
  "npx",
  [
    "wrangler",
    "d1",
    "execute",
    name,
    local ? "--local" : "--remote",
    "--file",
    join(outRoot, "all.sql"),
    ...(local ? [] : ["--yes"]),
  ],
  { cwd: repoRoot, stdio: "inherit", shell: process.platform === "win32" },
);
if (r.error || r.status !== 0) {
  console.error(
    "\nUpload failed. Check: (1) you ran `npx wrangler login`, (2) the database exists and database_id in " +
      "wrangler.toml is right, (3) you ran `npm run db:migrate` (or `db:migrate:local`) first.",
  );
  process.exit(r.status || 1);
}
console.log("\nDone.");
