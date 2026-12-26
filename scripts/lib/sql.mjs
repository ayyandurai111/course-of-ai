// Turns the courses into SQLite SQL for Cloudflare D1.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// D1 refuses a single SQL statement longer than 100,000 bytes. Stay a little under it.
export const MAX_STATEMENT_BYTES = 98_000;

// A SQLite string literal: wrap in single quotes and double every single quote. Nothing else needs escaping.
export const q = (value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (text.includes("\0"))
    throw new Error(
      "The text contains a NUL character, which a database cannot store.",
    );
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

// Upserts the categories (courses/categories.json). Safe to run again; it never deletes a category.
export const categoriesSql = (categories) =>
  categories
    .map(
      (c) =>
        `INSERT INTO categories (id, name, sort) VALUES (${q(c.id)}, ${q(c.name)}, ${Number(c.sort)})\n` +
        `ON CONFLICT (id) DO UPDATE SET name = excluded.name, sort = excluded.sort;\n`,
    )
    .join("");

export const courseSql = (c) =>
  checkSize(
    `-- Course: ${c.id}\n` +
      `INSERT INTO courses (id, title, description, category, highlights, topics, published, sort) VALUES (\n` +
      `  ${q(c.id)}, ${q(c.title)}, ${q(c.description)}, ${q(c.category ?? "developer")},\n` +
      `  ${q(c.highlights)}, ${q(c.topics)}, ${c.published ? 1 : 0}, ${Number(c.sort)}\n)\n` +
      `ON CONFLICT (id) DO UPDATE SET\n` +
      `  title = excluded.title, description = excluded.description, category = excluded.category,\n` +
      `  highlights = excluded.highlights,\n` +
      `  topics = excluded.topics, published = excluded.published, sort = excluded.sort;\n`,
    `Course ${c.id}`,
  );

// The visual lesson is one JSON text, or NULL when the lesson has none (so a deleted visual.json also clears the column).
const visualValue = (l) => (l.visual == null ? "NULL" : q(l.visual));

// The "New" / "Updated" timestamps are not written here: triggers in migrations/0001_schema.sql move them,
// and only when a lesson's text or code really changed.
// One INSERT ... ON CONFLICT with the whole lesson. Used when it fits D1's size limit.
const wholeLessonSql = (l) =>
  `-- ${l.course_id}, lesson ${l.number}\n` +
  `INSERT INTO lessons (course_id, number, title, header, steps, files, visual) VALUES (\n` +
  `  ${q(l.course_id)}, ${Number(l.number)},\n  ${q(l.title)},\n  ${q(l.header)},\n` +
  `  ${q(l.steps)},\n  ${q(l.files)},\n  ${visualValue(l)}\n)\n` +
  `ON CONFLICT (course_id, number) DO UPDATE SET\n` +
  `  title = excluded.title, header = excluded.header, steps = excluded.steps,\n` +
  `  files = excluded.files, visual = excluded.visual;\n`;

// A big lesson (every lesson carries the whole project so far, so late lessons grow) is sent in pieces:
//   1. the lesson text, with the files left as they are ('{}' on the first run),
//   2. one small statement per code file (json_set puts that file into the files column),
//   3. one statement that drops files that no longer exist in the lesson folder.
// Every step is repeatable: running it again with unchanged files changes nothing, so the "Updated" tag does not move.
const splitLessonSql = (l) => {
  const where = `WHERE course_id = ${q(l.course_id)} AND number = ${Number(l.number)}`;
  const names = Object.keys(l.files);
  const parts = [
    `-- ${l.course_id}, lesson ${l.number} (sent in ${names.length + 2} pieces: it is too big for one statement)\n` +
      `INSERT INTO lessons (course_id, number, title, header, steps, files, visual) VALUES (\n` +
      `  ${q(l.course_id)}, ${Number(l.number)},\n  ${q(l.title)},\n  ${q(l.header)},\n  ${q(l.steps)},\n  '{}',\n  ${visualValue(l)}\n)\n` +
      `ON CONFLICT (course_id, number) DO UPDATE SET\n` +
      `  title = excluded.title, header = excluded.header, steps = excluded.steps, visual = excluded.visual;\n`,
  ];
  for (const name of names) {
    if (name.includes('"'))
      throw new Error(
        `File name ${name} has a double quote, which is not allowed.`,
      );
    parts.push(
      `UPDATE lessons SET files = json_set(files, ${q(`$."${name}"`)}, ${q(l.files[name])}) ${where};\n`,
    );
  }
  parts.push(
    `UPDATE lessons SET files = (SELECT json_group_object(key, value) FROM json_each(lessons.files) ` +
      `WHERE key IN (${names.map(q).join(", ") || "''"})) ${where};\n`,
  );
  return parts
    .map((p, i) =>
      checkSize(p, `Piece ${i + 1} of lesson ${l.number} of ${l.course_id}`),
    )
    .join("");
};

export const lessonSql = (l) => {
  const whole = wholeLessonSql(l);
  return Buffer.byteLength(whole) <= MAX_STATEMENT_BYTES
    ? whole
    : splitLessonSql(l);
};

// Everything for all courses as one SQL text: categories first, then each course before its lessons.
export const allSql = (courses, categories = []) =>
  [
    ...(categories.length ? [categoriesSql(categories)] : []),
    ...courses.flatMap(({ course, lessons }) => [
      courseSql(course),
      ...lessons.map(lessonSql),
    ]),
  ].join("\n");

// Writes <outRoot>/<course-id>/{00-course.sql, lesson-NN.sql, all.sql} and <outRoot>/all.sql.
export function writeSqlFiles(courses, outRoot, categories = []) {
  mkdirSync(outRoot, { recursive: true });
  for (const { course, lessons } of courses) {
    const outDir = join(outRoot, course.id);
    mkdirSync(outDir, { recursive: true });
    const parts = [courseSql(course)];
    writeFileSync(join(outDir, "00-course.sql"), parts[0]);
    for (const l of lessons) {
      const sql = lessonSql(l);
      writeFileSync(
        join(outDir, `lesson-${String(l.number).padStart(2, "0")}.sql`),
        sql,
      );
      parts.push(sql);
    }
    writeFileSync(join(outDir, "all.sql"), parts.join("\n"));
  }
  writeFileSync(join(outRoot, "all.sql"), allSql(courses, categories));
}
