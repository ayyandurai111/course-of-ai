// Turns the courses into SQLite SQL for Cloudflare D1.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// D1 refuses a single SQL statement longer than 100,000 bytes. Stay a little under it.
export const MAX_STATEMENT_BYTES = 98_000;

// A SQLite string literal: wrap in single quotes and double every single quote. Nothing else needs escaping.
export const q = (value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (text.includes("\0"))
    throw new Error("The text contains a NUL character, which a database cannot store.");
  return `'${text.replaceAll("'", "''")}'`;
};

const checkSize = (sql, what) => {
  const bytes = Buffer.byteLength(sql);
  if (bytes > MAX_STATEMENT_BYTES)
    throw new Error(
      `${what} is ${bytes} bytes as SQL. Cloudflare D1 allows about 100,000 bytes per statement. ` +
        `Make the lesson smaller (fewer or shorter code files), or split it into two lessons.`,
    );
  return sql;
};

export const courseSql = (c) =>
  checkSize(
    `-- Course: ${c.id}\n` +
      `INSERT INTO courses (id, title, description, highlights, topics, published, sort) VALUES (\n` +
      `  ${q(c.id)}, ${q(c.title)}, ${q(c.description)},\n` +
      `  ${q(c.highlights)}, ${q(c.topics)}, ${c.published ? 1 : 0}, ${Number(c.sort)}\n)\n` +
      `ON CONFLICT (id) DO UPDATE SET\n` +
      `  title = excluded.title, description = excluded.description, highlights = excluded.highlights,\n` +
      `  topics = excluded.topics, published = excluded.published, sort = excluded.sort;\n`,
    `Course ${c.id}`,
  );

// The "New" / "Updated" timestamps are not written here: triggers in migrations/0001_schema.sql move them,
// and only when a lesson's text or code really changed.
export const lessonSql = (l) =>
  checkSize(
    `-- ${l.course_id}, lesson ${l.number}\n` +
      `INSERT INTO lessons (course_id, number, title, header, steps, exercise, files) VALUES (\n` +
      `  ${q(l.course_id)}, ${Number(l.number)},\n  ${q(l.title)},\n  ${q(l.header)},\n` +
      `  ${q(l.steps)},\n  ${q(l.exercise)},\n  ${q(l.files)}\n)\n` +
      `ON CONFLICT (course_id, number) DO UPDATE SET\n` +
      `  title = excluded.title, header = excluded.header, steps = excluded.steps,\n` +
      `  exercise = excluded.exercise, files = excluded.files;\n`,
    `Lesson ${l.number} of ${l.course_id}`,
  );

// Everything for all courses as one SQL text, course first so the lessons find their course.
export const allSql = (courses) =>
  courses.flatMap(({ course, lessons }) => [courseSql(course), ...lessons.map(lessonSql)]).join("\n");

// Writes <outRoot>/<course-id>/{00-course.sql, lesson-NN.sql, all.sql} and <outRoot>/all.sql.
export function writeSqlFiles(courses, outRoot) {
  mkdirSync(outRoot, { recursive: true });
  for (const { course, lessons } of courses) {
    const outDir = join(outRoot, course.id);
    mkdirSync(outDir, { recursive: true });
    const parts = [courseSql(course)];
    writeFileSync(join(outDir, "00-course.sql"), parts[0]);
    for (const l of lessons) {
      const sql = lessonSql(l);
      writeFileSync(join(outDir, `lesson-${String(l.number).padStart(2, "0")}.sql`), sql);
      parts.push(sql);
    }
    writeFileSync(join(outDir, "all.sql"), parts.join("\n"));
  }
  writeFileSync(join(outRoot, "all.sql"), allSql(courses));
}
