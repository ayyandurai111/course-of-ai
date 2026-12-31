// Reads every course folder and turns it into plain objects (no network, no keys needed).
//
// Layout:
//   courses/categories.json                   the categories (id, name, sort), e.g. "developer"
//   courses/<course-id>/course.json            title, description, category, published, sort
//   courses/<course-id>/lesson-01-introduction/  lesson 1: the introduction (a normal lesson)
//   courses/<course-id>/lesson-02-name/        lesson.md, code/
// Lessons are numbered from 1 and have no gaps.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { checkVisual } from "./visual.mjs";

// Lessons were written for a local server. On the website all code comes from one tool,
// get_code, so the teacher notes are updated to match.
const forWebsite = (text) =>
  text
    .replace(/setup_lesson_code/g, "get_code")
    .replace(/show_code/g, "get_code");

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

  if (header.includes("Teacher note (flow: five stages)"))
    checkFiveStages(steps, `courses/${courseId}/${folder}`);
  else if (/^Format: overview\s*$/m.test(header)) {
    if (steps.length !== 1 || !steps[0].startsWith("## Overview"))
      throw new Error(
        `courses/${courseId}/${folder}/lesson.md: an overview needs one "## Overview" section`,
      );
  } else if (/^Format: question-led\s*$/m.test(header)) {
    const names = steps.map((s) => s.match(/^## (?:Stage \d: )?(\w+)/)?.[1]);
    if (names.join() !== STAGES.join())
      throw new Error(
        `courses/${courseId}/${folder}/lesson.md: needs the stages ${STAGES.join(", ")} (found ${names.join(", ")})`,
      );
  }

  const files = {};
  // A lesson may have no code/ folder (the ml-dl-engineer lessons keep their snippet in the lesson text).
  const codeDir = join(dir, "code");
  for (const file of existsSync(codeDir) ? walk(codeDir) : []) {
    if (file.endsWith(".pyc") || file.includes("__pycache__")) continue;
    files[relative(join(dir, "code"), file).split(sep).join("/")] =
      readText(file);
  }

  // The visual lesson is optional. A lesson without visual.json simply has none on the website.
  const visualFile = join(dir, "visual.json");
  const visual = existsSync(visualFile)
    ? checkVisual(readText(visualFile), text, `courses/${courseId}/${folder}`)
    : null;

  return {
    course_id: courseId,
    number: Number(folder.match(/^lesson-(\d+)-/)[1]),
    title: header.split("\n")[0].replace(/^#\s*/, "").trim(),
    header: forWebsite(header),
    steps: steps.map(forWebsite),
    files,
    visual,
  };
}

// The question-led format (server/fiveStage.ts): four stages in this order, each with a teacher note, and short
// enough to be served as one reply.
const STAGES = ["Problem", "Concept", "Code", "Wrap"];
export const MAX_STAGE_CHARS = 7000;
function checkFiveStages(steps, where) {
  const bad = (why) => {
    throw new Error(`${where}/lesson.md: ${why}`);
  };
  const names = steps.map((s) =>
    s
      .split("\n")[0]
      .replace(/^##\s*/, "")
      .trim(),
  );
  if (names.join() !== STAGES.join())
    bad(
      `needs the headings "## ${STAGES.join('", "## ')}" (found ${names.join(", ")})`,
    );
  steps.forEach((s, i) => {
    for (const note of ["question", "hint", "answer"])
      if (!s.includes(`Teacher note (${note}):`))
        bad(`${STAGES[i]} needs a "Teacher note (${note}):" line`);
    if (s.length > MAX_STAGE_CHARS)
      bad(
        `${STAGES[i]} is ${s.length} characters, the limit is ${MAX_STAGE_CHARS}`,
      );
  });
}

// course.json values end up in the database (and in the SQL files), so they are checked first.
function checkMeta(courseId, meta, categoryIds) {
  const bad = (why) => {
    throw new Error(`courses/${courseId}/course.json: ${why}`);
  };
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(courseId))
    bad("the folder name must be a slug: a-z, 0-9 and dashes");
  if (typeof meta.title !== "string" || !meta.title.trim())
    bad("title must be text");
  if (meta.description !== undefined && typeof meta.description !== "string")
    bad("description must be text");
  if (
    meta.category !== undefined &&
    !(typeof meta.category === "string" && categoryIds.has(meta.category))
  )
    bad(
      `category must be one of: ${[...categoryIds].join(", ")} (add new ones to courses/categories.json)`,
    );
  if (meta.published !== undefined && typeof meta.published !== "boolean")
    bad("published must be true or false");
  if (
    meta.topics !== undefined &&
    !(
      Array.isArray(meta.topics) &&
      meta.topics.length <= 6 &&
      meta.topics.every(
        (t) => typeof t === "string" && t.trim() && t.length <= 30,
      )
    )
  )
    bad("topics must be a list of up to 6 short texts (30 characters each)");
  if (meta.sort !== undefined && !Number.isInteger(meta.sort))
    bad("sort must be a whole number");
}

// courses/categories.json: [{ "id": "developer", "name": "Developer", "sort": 1 }, ...]
// A new category is one more entry here (no database migration), then `npm run courses:push`.
export const DEFAULT_CATEGORY = "developer";
// A category id is also a web address (/<id>/mcp), so it must not collide with a path the site already uses.
export const RESERVED_CATEGORY_IDS = [
  "api",
  "mcp",
  "admin",
  "dashboard",
  "courses",
  "learn",
  "oauth",
  "checkout",
  "payment",
  "purchases",
  "study",
  "pricing",
  "assets",
  "brand",
  "images",
  "story",
  "visual",
  "course-thumbnails",
];
export function readCategories(root) {
  const file = join(root, "categories.json");
  const bad = (why) => {
    throw new Error(`courses/categories.json: ${why}`);
  };
  if (!existsSync(file)) bad("the file is missing");
  const list = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(list) || !list.length)
    bad("must be a list with at least one category");
  const seen = new Set();
  for (const c of list) {
    if (
      !c ||
      typeof c.id !== "string" ||
      !/^[a-z0-9][a-z0-9-]{0,63}$/.test(c.id)
    )
      bad("every category needs an id: a slug (a-z, 0-9 and dashes)");
    if (seen.has(c.id)) bad(`the id "${c.id}" is used twice`);
    seen.add(c.id);
    if (RESERVED_CATEGORY_IDS.includes(c.id))
      bad(
        `"${c.id}" cannot be a category id: the website already uses /${c.id}`,
      );
    if (typeof c.name !== "string" || !c.name.trim() || c.name.length > 40)
      bad(`"${c.id}": name must be text of up to 40 characters`);
    if (c.sort !== undefined && !Number.isInteger(c.sort))
      bad(`"${c.id}": sort must be a whole number`);
  }
  if (!seen.has(DEFAULT_CATEGORY))
    bad(
      `the "${DEFAULT_CATEGORY}" category must exist (courses without a category use it)`,
    );
  return list.map((c) => ({
    id: c.id,
    name: c.name.trim(),
    sort: c.sort ?? 0,
  }));
}

function readCourse(root, courseId, categoryIds) {
  const courseDir = join(root, courseId);
  const meta = JSON.parse(readFileSync(join(courseDir, "course.json"), "utf8"));
  checkMeta(courseId, meta, categoryIds);
  const lessons = readdirSync(courseDir)
    .filter((n) => /^lesson-\d+-/.test(n))
    .sort()
    .map((folder) => readLesson(courseId, courseDir, folder));
  // A lesson needs an explanation (step 1) AND a coding step (step 2): the server hands the code out only after step 2 is
  // taught, so a lesson with one step could never be finished (the learner would be stuck in front of a locked lesson).
  for (const l of lessons)
    if (l.steps.length < 2 && !/^Format: overview\s*$/m.test(l.header))
      throw new Error(
        `courses/${courseId}/lesson-${l.number}: needs at least 2 steps ("## ..." headings), found ${l.steps.length}`,
      );
  // The ml-dl-engineer category teaches in exactly four steps (server/mlMcp.ts): 1 concept, 2 math, 3 questions and
  // answers, 4 code. The last step is a snippet for Google Colab, written in the lesson text (never a file in code/).
  if (meta.category === "ml-dl-engineer")
    for (const l of lessons) {
      const where = `courses/${courseId}/lesson-${l.number}`;
      if (l.steps.length !== 4)
        throw new Error(
          `${where}: the ml-dl-engineer category needs exactly 4 steps (concept, math, questions, code), found ${l.steps.length}`,
        );
      if (!/^```[a-z]*\n[\s\S]*?\n```/m.test(l.steps[3]))
        throw new Error(`${where}: step 4 (code) needs a fenced code block`);
      if (Object.keys(l.files).length)
        throw new Error(
          `${where}: ml-dl-engineer lessons keep the code snippet in step 4, not in a code/ folder`,
        );
    }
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
      category: meta.category ?? DEFAULT_CATEGORY,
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
  const categoryIds = new Set(readCategories(root).map((c) => c.id));
  return readdirSync(root)
    .filter((n) => existsSync(join(root, n, "course.json")))
    .sort()
    .map((id) => readCourse(root, id, categoryIds));
}

export function printSummary(courses) {
  for (const { course, lessons } of courses) {
    console.log(
      `${course.title} (${course.id}) [${course.category}] ${course.published ? "[published]" : "[draft]"}`,
    );
    for (const l of lessons) {
      console.log(
        `  ${l.title}: ${l.steps.length} steps, ${Object.keys(l.files).length} code files, ${l.visual ? "visual lesson" : "no visual"}`,
      );
    }
  }
}
