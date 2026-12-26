// Reads every course in ./courses and uploads it to your Cloudflare D1 database.
// Run it again any time you add a course or change a lesson.
//
//   Preview only (no network, no login):       npm run courses:check
//   Upload to Cloudflare (needs `npx wrangler login` once):   npm run courses:push
//   Upload to the local test database:          npm run courses:push -- --local
//   Only write the SQL (build/courses-sql/):    npm run courses:sql
//
// What it does, in order:
//   1. Reads every folder in ./courses (course.json + each lesson's lesson.md and code/) into plain objects.
//   2. Turns them into SQL files in build/courses-sql/ (and checks every statement fits D1's size limit).
//   3. Unless you asked to stop early (--sql or --dry-run), runs all.sql against the D1 database with wrangler.
//
// The SQL is safe to run again and again: an unchanged lesson is a no-op, a changed one is marked "Updated"
// (see the triggers in migrations/0001_schema.sql). It only inserts or updates rows: it never touches learners,
// enrollments or progress, and it never deletes. Two things to know:
//   - Categories come from courses/categories.json and are upserted first (migration 0021 creates the table).
//   - A course's title, description, category, topics, sort order AND "published" are overwritten from course.json each time.
//     If you unpublished a course in the admin panel, set "published": false in course.json too, or the next push
//     publishes it again.
//   - Deleting a lesson folder does not remove that lesson from the database; it stays until you delete it there.
//
// NOTE: this uploads COURSE CONTENT only (lessons, code, titles). A change to server code (server/*.ts, for example
// server/mcp.ts) is not a course change: it goes live with `npm run deploy`, not with courses:push.
//
// Content layout: see docs/ADDING_A_COURSE.md
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { loadEnv, repoRoot } from "./lib/env.mjs";
import {
  readCourses,
  readCategories,
  printSummary,
} from "./lib/read-courses.mjs";
import { writeSqlFiles } from "./lib/sql.mjs";

// Load .env / .dev.vars values (the scripts share one loader in scripts/lib/env.mjs).
loadEnv();

// Step 1: read the course folders. printSummary lists each course and its lessons, so you can see what will be uploaded.
const categories = readCategories(join(repoRoot, "courses"));
const courses = readCourses(join(repoRoot, "courses"));
printSummary(courses);

// Step 2: write the SQL files to build/courses-sql/ (git-ignored output).
const outRoot = join(repoRoot, "build", "courses-sql");
// Writing the SQL also checks every statement fits D1's size limit, so --dry-run catches a too-big lesson.
try {
  writeSqlFiles(courses, outRoot, categories);
} catch (e) {
  console.error("\n" + e.message);
  process.exit(1);
}

// --sql: stop here. You only wanted the SQL files (for example to run them by hand or review them).
if (process.argv.includes("--sql")) {
  console.log(
    "\nWrote SQL files to build/courses-sql/ (all.sql has everything).",
  );
  process.exit(0);
}

// --dry-run (npm run courses:check): everything above succeeded, so the courses are valid. Upload nothing.
if (process.argv.includes("--dry-run")) {
  console.log("\nDry run: nothing was uploaded.");
  process.exit(0);
}

// Step 3: upload. --local targets the test database on this computer; without it the REAL Cloudflare database is changed.
const local = process.argv.includes("--local");
const name = "DB"; // the binding name in wrangler.toml
console.log(
  `\nUploading to ${local ? "the LOCAL" : "the Cloudflare"} D1 database (binding ${name}) ...`,
);
// Same as typing:  npx wrangler d1 execute DB --remote --file build/courses-sql/all.sql --yes
// (--yes skips wrangler's "are you sure?" question, because this script is the confirmation; local runs never ask.)
// On Windows, npx is a .cmd file, so the command must go through the shell (the shell: line below).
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
// If wrangler could not start or reported a problem, say the three usual causes and pass its exit code on.
if (r.error || r.status !== 0) {
  console.error(
    "\nUpload failed. Check: (1) you ran `npx wrangler login`, (2) the database exists and database_id in " +
      "wrangler.toml is right, (3) you ran `npm run db:migrate` (or `db:migrate:local`) first.",
  );
  process.exit(r.status || 1);
}
console.log("\nDone.");
