// Course categories: courses/categories.json is checked, every course has a known category, and the SQL carries it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  readCategories,
  readCourses,
} from "../../scripts/lib/read-courses.mjs";
import { allSql } from "../../scripts/lib/sql.mjs";

const real = join(import.meta.dirname, "..", "..", "courses");

test("every real course has a category that exists in categories.json", () => {
  const ids = new Set(readCategories(real).map((c) => c.id));
  assert.ok(ids.has("developer"));
  const courses = readCourses(real);
  assert.ok(courses.length > 0);
  for (const { course } of courses)
    assert.ok(ids.has(course.category), course.id);
});

test("the SQL upserts categories first and writes each course's category", () => {
  const categories = readCategories(real);
  const sql = allSql(readCourses(real), categories);
  assert.ok(
    sql.indexOf("INSERT INTO categories") < sql.indexOf("INSERT INTO courses"),
  );
  assert.match(sql, /category = excluded\.category/);
});

test("an unknown category is refused, with the allowed ones named", () => {
  const root = mkdtempSync(join(tmpdir(), "cats-"));
  writeFileSync(
    join(root, "categories.json"),
    JSON.stringify([{ id: "developer", name: "Developer" }]),
  );
  cpSync(join(real, "code-mode"), join(root, "code-mode"), { recursive: true });
  const f = join(root, "code-mode", "course.json");
  writeFileSync(f, JSON.stringify({ title: "T", category: "marketing" }));
  assert.throws(() => readCourses(root), /category must be one of: developer/);
});

test("categories.json must be valid and keep the default category", () => {
  const root = mkdtempSync(join(tmpdir(), "cats-"));
  const put = (v) =>
    writeFileSync(join(root, "categories.json"), JSON.stringify(v));
  put([{ id: "Bad Id", name: "x" }]);
  assert.throws(() => readCategories(root), /slug/);
  put([
    { id: "developer", name: "A" },
    { id: "developer", name: "B" },
  ]);
  assert.throws(() => readCategories(root), /used twice/);
  put([{ id: "marketing", name: "Marketing" }]);
  assert.throws(() => readCategories(root), /"developer" category must exist/);
  mkdirSync(join(root, "x"));
});
