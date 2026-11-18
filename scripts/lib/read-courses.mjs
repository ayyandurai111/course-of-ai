// Reads every course folder and turns it into plain objects (no network, no keys needed).
//
// Layout:
//   courses/<course-id>/course.json            title, description, published, sort
//   courses/<course-id>/lesson-01-introduction/  lesson 1: the introduction (a normal lesson)
//   courses/<course-id>/lesson-02-name/        lesson.md, code/
// Lessons are numbered from 1 and have no gaps.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

// Lessons were written for a local server. On the website all code comes from one tool,
// get_code, so the teacher notes are updated to match.
const forWebsite = (text) =>
  text.replace(/setup_lesson_code/g, "get_code").replace(/show_code/g, "get_code");

// Windows editors (and git) may save the same text with CRLF line endings. The database compares lessons
// letter by letter to decide "Updated", so read every file with plain LF endings: a lesson then only counts as
// changed when its words changed, never because of how the file was saved.
const readText = (file) => readFileSync(file, "utf8").replace(/\r\n?/g, "\n");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function readLesson(courseId, courseDir, folder) {
  const dir = join(courseDir, folder);
  const text = readText(join(dir, "lesson.md"));
  const [header, ...steps] = text.split(/^(?=## )/m).map((p) => p.trim());

  const files = {};
  for (const file of walk(join(dir, "code"))) {
    if (file.endsWith(".pyc") || file.includes("__pycache__")) continue;
    files[relative(join(dir, "code"), file).split(sep).join("/")] = readText(file);
  }

  return {
    course_id: courseId,
    number: Number(folder.match(/^lesson-(\d+)-/)[1]),
    title: header.split("\n")[0].replace(/^#\s*/, "").trim(),
    header: forWebsite(header),
    steps: steps.map(forWebsite),
    files,
  };
}

// course.json values end up in the database (and in the SQL files), so they are checked first.
function checkMeta(courseId, meta) {
  const bad = (why) => {
    throw new Error(`courses/${courseId}/course.json: ${why}`);
  };
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(courseId)) bad("the folder name must be a slug: a-z, 0-9 and dashes");
  if (typeof meta.title !== "string" || !meta.title.trim()) bad("title must be text");
  if (meta.description !== undefined && typeof meta.description !== "string") bad("description must be text");
  if (meta.published !== undefined && typeof meta.published !== "boolean")
    bad("published must be true or false");
  if (
    meta.topics !== undefined &&
    !(
      Array.isArray(meta.topics) &&
      meta.topics.length <= 6 &&
      meta.topics.every((t) => typeof t === "string" && t.trim() && t.length <= 30)
    )
  )
    bad("topics must be a list of up to 6 short texts (30 characters each)");
  if (meta.sort !== undefined && !Number.isInteger(meta.sort)) bad("sort must be a whole number");
}

function readCourse(root, courseId) {
  const courseDir = join(root, courseId);
  const meta = JSON.parse(readFileSync(join(courseDir, "course.json"), "utf8"));
  checkMeta(courseId, meta);
  const lessons = readdirSync(courseDir)
    .filter((n) => /^lesson-\d+-/.test(n))
    .sort()
    .map((folder) => readLesson(courseId, courseDir, folder));
  // A lesson needs an explanation (step 1) AND a coding step (step 2): the server hands the code out only after step 2 is
  // taught, so a lesson with one step could never be finished (the learner would be stuck in front of a locked lesson).
  for (const l of lessons)
    if (l.steps.length < 2)
      throw new Error(`courses/${courseId}/lesson-${l.number}: needs at least 2 steps ("## ..." headings), found ${l.steps.length}`);
  const numbers = lessons.map((l) => l.number);
  if (numbers.some((n, i) => n !== i + 1))
    throw new Error(
      `${courseId}: lessons must be numbered 1, 2, 3 ... with no gap (found ${numbers.join(", ")}). Lesson 1 is the introduction.`,
    );
  return {
    course: {
      id: courseId,
      title: meta.title,
      description: meta.description ?? "",
      // Public list of lesson titles for the course page (no lesson content).
      highlights: lessons.map((l) => l.title.replace(/^Lesson \d+:\s*/, "")),
      topics: meta.topics ?? [],
      published: meta.published ?? false,
      sort: meta.sort ?? 0,
    },
    lessons,
  };
}

export function readCourses(root) {
  return readdirSync(root)
    .filter((n) => existsSync(join(root, n, "course.json")))
    .sort()
    .map((id) => readCourse(root, id));
}

export function printSummary(courses) {
  for (const { course, lessons } of courses) {
    console.log(`${course.title} (${course.id}) ${course.published ? "[published]" : "[draft]"}`);
    for (const l of lessons) {
      console.log(`  ${l.title}: ${l.steps.length} steps, ${Object.keys(l.files).length} code files`);
    }
  }
}
