// The courses MCP server. Streamable HTTP, stateless, protected by OAuth sign-in (our own OAuth server, see betterAuth.ts).
// Endpoint: https://<your-site>/mcp  (a Cloudflare Pages Function, same address as the website)
//
// One key works for every course. Each tool call checks that the learner is
// enrolled in the course it asks about. The one exception is the free trial: lessons 1 and 2 of every
// published course are open to any signed-in learner. Anything else the learner has not bought
// gives the same answer as a course that does not exist.
import { Hono } from "hono";
import { McpServer, StreamableHttpTransport } from "mcp-lite";
import { z } from "zod";
import { db } from "./db.ts";
import { isExpired } from "./dates.ts";
import { AuthThrottled, authenticate, isAdminUser } from "./auth.ts";
import { type Env, getEnv, setEnv } from "./env.ts";
import { API_HEADERS, jsonResponse, readBodyLimited } from "./http.ts";
import {
  FIRST_LESSON,
  FREE_TRIAL_LAST_LESSON,
  FREE_TRIAL_LESSONS,
  isFreeLesson,
  lessonStates,
  resumePoint,
} from "./order.ts";
import { tooMany } from "./ratelimit.ts";
import type { StateRow } from "./order.ts";
import { TEACHER_GUIDE, TEACHER_GUIDE_BRIEF } from "./guide.ts";
import { unifiedDiff } from "./diff.ts";

// Limits on what a tool call may contain. Real lessons are far below these numbers.
const courseArg = z.string().max(64);
// Only an upper bound: a number that is too small gets a friendly message from the tool itself.
const lessonArg = z.number().int().max(10_000);
const stepArg = z.number().int().max(10_000);

// Lesson 1 is the introduction (lessons start at 1). It is a normal lesson, but it is also where the learner's goal is set.
const INTRO_LESSON = FIRST_LESSON;

type Reply = { content: { type: "text"; text: string }[]; isError?: boolean };

const ok = (text: string): Reply => ({ content: [{ type: "text", text }] });
const fail = (text: string): Reply => ({ content: [{ type: "text", text }], isError: true });

// ---- Who is calling, and which courses are theirs? --------------------------

// `enrolled` = courses the learner has (bought, granted, or admin). `trial` = published courses they may
// only sample: lessons 1 to FREE_TRIAL_LAST_LESSON are free, the rest needs an enrollment.
type Caller = { userId: string; enrolled: string[]; trial: string[] };

async function authenticateCaller(req: Request): Promise<Caller | null> {
  // The only credential is an OAuth access token, issued by our own OAuth server when the learner
  // signs in and clicks Allow. Its signature, issuer, audience and expiry are checked (see betterAuth.ts).
  // This is the one door an OAuth app's token is meant for.
  const user = await authenticate(req, { door: "mcp" });
  if (!user) return null;
  const userId = user.id;

  // Testing: an admin has every course open, free, published or not. No enrollment row is needed or written.
  if (isAdminUser(user, getEnv().ADMIN_EMAILS)) {
    const { data: all } = await db.from("courses").select("id");
    const ids = (all ?? []).map((r: { id: string }) => r.id);
    return ids.length ? { userId, enrolled: ids, trial: [] } : null;
  }

  const { data: rows } = await db
    .from("enrollments")
    .select("course_id, expires_at")
    .eq("user_id", userId)
    .eq("status", "active");
  // A course whose access period has ended is closed for the AI app too (checked here on every request).
  const now = Date.now();
  const enrolled = (rows ?? [])
    .filter((r: { expires_at: string | null }) => !isExpired(r.expires_at, now))
    .map((r: { course_id: string }) => r.course_id);

  // Free trial: every published course the learner does not own yet, for its first lessons only.
  const { data: pub, error } = await db.from("courses").select("id").eq("published", true);
  if (error) throw new Error(error.message);
  const trial = (pub ?? []).map((r: { id: string }) => r.id).filter((id: string) => !enrolled.includes(id));
  if (enrolled.length === 0 && trial.length === 0) return null;

  return { userId, enrolled, trial };
}

// ---- Data helpers ----------------------------------------------------------

type LessonRow = {
  number: number;
  header: string;
  steps: string[];
  exercise: string;
  files: Record<string, string>;
};

// Fetch only the columns a tool needs (the code files can be large).
async function getLesson<K extends keyof LessonRow>(
  course: string,
  number: number,
  columns: K[],
): Promise<Pick<LessonRow, K | "number"> | null> {
  const { data } = await db
    .from("lessons")
    .select(["number", ...columns].join(", "))
    .eq("course_id", course)
    .eq("number", number)
    .maybeSingle();
  return data as Pick<LessonRow, K | "number"> | null;
}

// Never echo long or odd text back: show at most 64 plain characters of what the caller sent.
const shown = (text: string) => text.replace(/[^\w .-]/g, "?").slice(0, 64);
const noCourse = (course: string) =>
  fail(`You are not enrolled in a course called '${shown(course)}'. Use list_courses to see your courses.`);
const noLesson = (n: number) =>
  fail(`There is no lesson ${n} in this course. Use list_lessons to see the lessons.`);

// null = no goal saved yet. undefined = the database could not be read (callers must not guess).
async function getGoal(userId: string, course: string): Promise<string | null | undefined> {
  const { data, error } = await db
    .from("learner_goals")
    .select("goal")
    .eq("user_id", userId)
    .eq("course_id", course)
    .maybeSingle();
  if (error) return undefined;
  return (data as { goal: string } | null)?.goal ?? null;
}

// Where the learner is in a course: every lesson (number + title), which are done, and the saved goal.
// ONE round trip (three queries at the same time). Every tool that needs the learner's place uses this,
// so a tool call costs the same few queries however it is called.
type Position = { all: { number: number; title: string }[]; done: Set<number>; goal: string | null };

async function loadPosition(userId: string, course: string): Promise<Position | Reply> {
  const [{ data: all, error: e1 }, { data: done, error: e2 }, goal] = await Promise.all([
    db.from("lessons").select("number, title").eq("course_id", course),
    db.from("progress").select("lesson").eq("user_id", userId).eq("course_id", course),
    getGoal(userId, course),
  ]);
  // Fail CLOSED. If the database could not answer, "no rows" must not be read as "nothing is locked".
  if (e1 || e2 || goal === undefined)
    return fail("The lessons could not be checked right now. Please try again in a moment.");
  return {
    all: (all ?? []) as { number: number; title: string }[],
    done: new Set((done ?? []).map((r: { lesson: number }) => r.lesson)),
    goal,
  };
}

const isReply = (x: Position | Reply): x is Reply => "content" in x;
const nameIn = (pos: Position, n: number | undefined) =>
  pos.all.find((r) => r.number === n)?.title.replace(/^Lesson \d+:\s*/, "") ?? "the lesson before it";

// The lesson the learner should study now, chosen by the SERVER, so the AI cannot pick a wrong one.
//   1. A course with an introduction and no saved goal: the introduction (lesson 1).
//   2. Otherwise the first lesson that is not done.
// Returns the lesson number, or null when every lesson is done.
function pickCurrent(pos: Position): number | null {
  if (pos.goal === null && pos.all.some((r) => r.number === INTRO_LESSON)) return INTRO_LESSON;
  const states = lessonStates(
    pos.all.map((r) => r.number),
    pos.done,
  );
  return [...states].find(([, st]) => st === "current")?.[0] ?? null;
}

// Two rules before a lesson opens. Returns an error reply if one is broken, or null if the lesson may be opened.
//   1. Lesson 1 (the introduction) comes first, and it is where the learner says what agent they want to build
//      (a saved goal). Lesson 1 itself needs no goal. Every other lesson needs one.
//   2. Lessons are taken in order: every lesson before this one is done.
// Pass `known` when the position was already loaded for this call (saves the queries).
// Returns null when the lesson does not exist, so the caller can answer with noLesson as before.
async function lockedReply(
  userId: string,
  course: string,
  lesson: number,
  known?: Position,
): Promise<Reply | null> {
  const pos = known ?? (await loadPosition(userId, course));
  if (isReply(pos)) return pos;
  // Only a course that has an introduction asks for a goal. A course without an introduction opens freely.
  const hasIntro = pos.all.some((r) => r.number === INTRO_LESSON);
  if (pos.goal === null && hasIntro && lesson !== INTRO_LESSON) {
    return fail(
      "The introduction is not done yet. Teach lesson 1 (the introduction) with get_lesson, ask the learner " +
        "what agent they want to build, and save the answer with save_goal. Then finish lesson 1, and lesson 2 opens.",
    );
  }
  const states = lessonStates(
    pos.all.map((r) => r.number),
    pos.done,
  );
  if (states.get(lesson) !== "locked") return null;
  const current = [...states].find(([, st]) => st === "current")?.[0];
  return fail(
    `The lesson "${nameIn(pos, lesson)}" is locked. Lessons must be done in order. ` +
      `Finish "${nameIn(pos, current)}" first (get_exercise, then save_progress), then "${nameIn(pos, lesson)}" opens. ` +
      `Tell the learner this kindly and offer to continue with "${nameIn(pos, current)}". ` +
      `Refer to lessons by their name, never by their number.`,
  );
}

// ---- The server (built per request, so every call knows its learner) --------

function buildHandler({ userId, enrolled, trial }: Caller) {
  const mcp = new McpServer({
    name: "ai-courses",
    version: "2.0.0",
    schemaAdapter: (schema) => z.toJSONSchema(schema as z.ZodType),
  });

  // A course is reachable when it is owned or open for the free trial.
  const has = (course: string) => enrolled.includes(course) || trial.includes(course);
  const onTrial = (course: string) => !enrolled.includes(course) && trial.includes(course);
  // Trial learners may not go past the free lessons. Same message everywhere, so the AI can tell the learner kindly.
  const paidOnly = (course: string, lesson: number): Reply | null =>
    onTrial(course) && !isFreeLesson(lesson)
      ? fail(
          `That lesson is not part of the free trial (the free trial covers only the first ${FREE_TRIAL_LESSONS} lessons of this course). ` +
            `Tell the learner kindly that they can unlock the rest by enrolling in this course on the course website, ` +
            `then offer to continue with the free lessons. Refer to lessons by their name, never by their number.`,
        )
      : null;

  mcp.tool("list_courses", {
    description:
      "List the courses this learner is enrolled in, with their progress, plus the teaching rules you must follow. " +
      "Courses the learner owns are shown, plus every published course as a free trial (the first " +
      FREE_TRIAL_LESSONS +
      " lessons only). Call this first in every session. Always call lessons by their name, never by their number. " +
      "Call it with brief: true when you already hold the teaching rules in this conversation: the long rules are then left out.",
    inputSchema: z.object({ brief: z.boolean().optional() }),
    handler: async (args?: { brief?: boolean }) => {
      const reachable = [...enrolled, ...trial];
      const [{ data: courses }, { data: lessons }, { data: done }, { data: saved }, { data: goals }] =
        await Promise.all([
          db.from("courses").select("id, title, description").in("id", reachable).order("sort"),
          db.from("lessons").select("course_id, number, title").in("course_id", reachable),
          db.from("progress").select("course_id, lesson").eq("user_id", userId).in("course_id", reachable),
          db
            .from("lesson_state")
            .select("course_id, lesson, last_step, total_steps")
            .eq("user_id", userId)
            .in("course_id", reachable),
          db.from("learner_goals").select("course_id, goal").eq("user_id", userId).in("course_id", reachable),
        ]);
      const goalLine = (id: string) => {
        const g = (goals ?? []).find((x: { course_id: string }) => x.course_id === id) as
          { goal: string } | undefined;
        return g
          ? `\n  Learner's goal: ${g.goal}`
          : "\n  Learner's goal: NOT SET YET. Start with lesson 1, the introduction.";
      };
      const resumeLine = (id: string) => {
        const own = (lessons ?? []).filter((l: { course_id: string }) => l.course_id === id);
        const states = lessonStates(
          own.map((l: { number: number }) => l.number),
          new Set(
            (done ?? [])
              .filter((r: { course_id: string }) => r.course_id === id)
              .map((r: { lesson: number }) => r.lesson),
          ),
        );
        const r = resumePoint(
          (saved ?? []).filter((x: { course_id: string }) => x.course_id === id),
          states,
        );
        if (r) return `\n  Resume: lesson ${r.lesson}, step ${r.step} of ${r.total}`;
        // No resume point: name the lesson to study next, so the AI needs no list_lessons call.
        const nextNo = [...states].find(([, st]) => st === "current")?.[0];
        const nextTitle = (own as { number: number; title: string }[]).find((l) => l.number === nextNo)?.title;
        return nextTitle ? `\n  Next lesson: ${nextTitle.replace(/^Lesson \d+:\s*/, "")}` : "";
      };
      const count = (rows: { course_id: string }[] | null, id: string) =>
        (rows ?? []).filter((r) => r.course_id === id).length;
      const list = (courses ?? [])
        .map(
          (c: { id: string; title: string; description: string }) =>
            `- ${c.id}: ${c.title} [${count(done, c.id)} of ${count(lessons, c.id)} lessons done]${trial.includes(c.id) ? ` [FREE TRIAL: the first ${FREE_TRIAL_LESSONS} lessons only. The rest needs enrollment on the course website]` : ""}\n  ${c.description}${goalLine(c.id)}${resumeLine(c.id)}`,
        )
        .join("\n");
      return ok(
        `${args?.brief === true ? TEACHER_GUIDE_BRIEF : TEACHER_GUIDE}\n\n---\nThe learner's courses (use the id before the colon as 'course'):\n${list || "(none)"}`,
      );
    },
  });

  mcp.tool("save_goal", {
    description:
      "Save the learner's goal: the agent they want to build, in one or two clear sentences, in their own words. " +
      "Call it in lesson 1, after the introduction question. Call it again if the learner changes their goal.",
    inputSchema: z.object({ course: courseArg, goal: z.string().max(5000) }),
    handler: async (args: { course: string; goal: string }) => {
      if (!has(args.course)) return noCourse(args.course);
      // Plain text only: control characters and invisible direction marks are dropped. The goal is shown
      // to the AI inside later lessons, so it must not be able to hide text there.
      const goal = args.goal
        .replace(/[\p{Cc}\p{Cf}]/gu, " ")
        .trim()
        .replace(/\s+/g, " ");
      if (goal.length < 3) {
        return fail(
          "The goal is empty. Ask the learner: what agent do you want to build? Then save their answer.",
        );
      }
      if (goal.length > 500) {
        return fail(
          `The goal is too long (${goal.length} characters, the limit is 500). Shorten it to one or two sentences.`,
        );
      }
      const { error } = await db.from("learner_goals").upsert({
        user_id: userId,
        course_id: args.course,
        goal,
        updated_at: new Date().toISOString(),
      });
      if (error) return fail("Could not save the goal. Please try again.");
      return ok(
        `Goal saved: "${goal}". From now on, write every lesson's code for this goal. Next: finish lesson 1 (get_exercise, then save_progress), then lesson 2 opens.`,
      );
    },
  });

  mcp.tool("list_lessons", {
    description:
      "List the lessons of one enrolled course: done, the one to study next, and locked ones. Lessons open in order, so a locked lesson cannot be taught yet. " +
      "Use the course id from list_courses.",
    inputSchema: z.object({ course: courseArg }),
    handler: async (args: { course: string }) => {
      if (!has(args.course)) return noCourse(args.course);
      const [{ data: lessons }, { data: done }, { data: saved }] = await Promise.all([
        db.from("lessons").select("number, title").eq("course_id", args.course).order("number"),
        db.from("progress").select("lesson").eq("user_id", userId).eq("course_id", args.course),
        db
          .from("lesson_state")
          .select("lesson, last_step, total_steps")
          .eq("user_id", userId)
          .eq("course_id", args.course),
      ]);
      const states = lessonStates(
        (lessons ?? []).map((l: { number: number }) => l.number),
        new Set((done ?? []).map((r: { lesson: number }) => r.lesson)),
      );
      const label = { done: "done", current: "not done, study this next", locked: "locked" } as const;
      return ok(
        (lessons ?? [])
          .map((l: { number: number; title: string }) => {
            const stopped = resumePoint((saved ?? []) as StateRow[], states);
            const where =
              stopped && stopped.lesson === l.number
                ? `, stopped at step ${stopped.step} of ${stopped.total}`
                : "";
            if (onTrial(args.course) && !isFreeLesson(l.number))
              return `${l.title} [not in the free trial: enroll to unlock]`;
            return `${l.title} [${label[states.get(l.number)!]}${where}]`;
          })
          .join("\n"),
      );
    },
  });

  mcp.tool("get_lesson", {
    description:
      "Get one step of a lesson. Normally call it with just the course (and no lesson, no step): the server picks the " +
      "lesson the learner must study now and continues where they stopped last time, so the order is always right. " +
      "Teach that step in your own words, then wait for the learner before you ask for the next step. " +
      "The result says how many steps the lesson has. The last step also carries the exercise, so you do not need a " +
      "separate call for it. Give `lesson` only to review a finished lesson; give `step` only to start again at step 1.",
    inputSchema: z.object({
      course: courseArg,
      lesson: lessonArg.optional(),
      step: stepArg.optional(),
    }),
    handler: async (args: { course: string; lesson?: number; step?: number }) => {
      if (!has(args.course)) return noCourse(args.course);
      // No lesson given: the server chooses (first lesson not done; the introduction until a goal is saved).
      let number = args.lesson;
      let pos: Position | undefined;
      if (number === undefined) {
        const loaded = await loadPosition(userId, args.course);
        if (isReply(loaded)) return loaded;
        pos = loaded;
        const current = pickCurrent(pos);
        if (current === null) {
          return ok(
            "Every lesson of this course is finished. Congratulate the learner in one or two sentences, " +
              "say what their agent can do now, and ask if they want to review a lesson or study another course.",
          );
        }
        number = current;
      }
      const lesson = await getLesson(args.course, number, ["header", "steps", "exercise"]);
      if (!lesson) return noLesson(number);
      const paid = paidOnly(args.course, lesson.number);
      if (paid) return paid;
      // A lesson the server just chose is open by definition. A lesson the AI named is checked.
      const locked = await lockedReply(userId, args.course, lesson.number, pos);
      if (locked) return locked;
      // Where did this learner stop last time? (Only for a lesson that is not finished.)
      const [{ data: saved }, finished] = await Promise.all([
        db
          .from("lesson_state")
          .select("last_step")
          .eq("user_id", userId)
          .eq("course_id", args.course)
          .eq("lesson", lesson.number)
          .maybeSingle(),
        pos
          ? Promise.resolve(false)
          : db
              .from("progress")
              .select("lesson")
              .eq("user_id", userId)
              .eq("course_id", args.course)
              .eq("lesson", lesson.number)
              .maybeSingle()
              .then((r: { data: unknown }) => !!r.data),
      ]);
      const savedStep = !finished && saved ? (saved as { last_step: number }).last_step : 1;
      const resuming = args.step === undefined && savedStep > 1 && savedStep <= lesson.steps.length;
      const step = args.step ?? (resuming ? savedStep : 1);
      if (step < 1 || step > lesson.steps.length) {
        return fail(
          `Lesson ${lesson.number} has ${lesson.steps.length} steps. Ask for a step from 1 to ${lesson.steps.length}.`,
        );
      }
      // Remember the step, so the next session (and the website) can pick up from here.
      // No write when the learner is simply asking for the step they are already on.
      if (!finished && !(saved && (saved as { last_step: number }).last_step === step)) {
        await db.from("lesson_state").upsert({
          user_id: userId,
          course_id: args.course,
          lesson: lesson.number,
          last_step: step,
          total_steps: lesson.steps.length,
          updated_at: new Date().toISOString(),
        });
      }
      const parts: string[] = [];
      if (resuming) {
        parts.push(
          `[Resuming: last time the learner stopped at step ${step} of ${lesson.steps.length}. Tell them so, and ask if they want to continue from step ${step} or start again from step 1 (get_lesson with step 1). If they want to start again, call get_lesson with step 1 now.]`,
        );
      }
      if (step === 1) parts.push(lesson.header);
      parts.push(lesson.steps[step - 1]);
      if (step < lesson.steps.length) {
        parts.push(
          `[Step ${step} of ${lesson.steps.length}. Teach this step, then wait for the learner before you ask for step ${step + 1}.]`,
        );
      } else {
        parts.push(
          `[Step ${step} of ${lesson.steps.length}, the last one. Teach it and wait for the learner. Then give them the exercise below ` +
            `(never before), help them, and call save_progress when it is done.]`,
          `--- EXERCISE (for you: do not show it until the last step is taught) ---\n${lesson.exercise}`,
        );
      }
      return ok(parts.join("\n\n"));
    },
  });

  mcp.tool("get_lesson_code", {
    description:
      "Get the reference code of a lesson (a working example). Use it to write the learner's own agent, for their goal, " +
      "into the folder my-agent, adding to what earlier lessons built. The learner does not write code. " +
      "With a filename it returns only that reference file, so you can explain it piece by piece. " +
      "From lesson 3 on it sends only what CHANGED since the lesson before (new files in full, changed files as a diff, " +
      "unchanged files by name), to save tokens. Pass full: true to get every file in full, for example when the project folder " +
      "does not hold the earlier lessons' code.",
    inputSchema: z.object({
      course: courseArg,
      lesson: lessonArg,
      filename: z.string().max(200).optional(),
      full: z.boolean().optional(),
    }),
    handler: async (args: { course: string; lesson: number; filename?: string; full?: boolean }) => {
      if (!has(args.course)) return noCourse(args.course);
      const lesson = await getLesson(args.course, args.lesson, ["files"]);
      if (!lesson) return noLesson(args.lesson);
      const paid = paidOnly(args.course, lesson.number);
      if (paid) return paid;
      const locked = await lockedReply(userId, args.course, lesson.number);
      if (locked) return locked;
      const names = Object.keys(lesson.files).sort();
      if (args.filename) {
        // Own keys only: names like "constructor" or "__proto__" must not find anything.
        const content = Object.hasOwn(lesson.files, args.filename) ? lesson.files[args.filename] : undefined;
        if (typeof content !== "string") {
          return fail(`No file '${args.filename}' in lesson ${lesson.number}. Files: ${names.join(", ")}`);
        }
        return ok(content);
      }
      const goal = (await getGoal(userId, args.course)) ?? "(not set)";
      if (lesson.number === INTRO_LESSON) {
        return ok(
          `Setup files for lesson 1. Write them into the folder my-agent in the learner's folder (create the folder if it is missing). ` +
            `check_setup.py only looks at the computer: it makes no model call and never prints the API key. ` +
            `Give the learner the exact commands (pip install -r requirements.txt, then python check_setup.py) and wait for what they see. ` +
            `If you cannot write files, show each file in full and tell the learner its name.\n\n` +
            names.map((n) => `=== FILE: ${n} ===\n${lesson.files[n]}\n=== END FILE ===`).join("\n\n"),
        );
      }
      // From lesson 3 on, send only what changed since the lesson before. Most files repeat from lesson to lesson,
      // and the learner's folder already holds them, so sending them again only costs tokens.
      let blocks = names.map((n) => `=== FILE: ${n} ===\n${lesson.files[n]}\n=== END FILE ===`);
      let changesNote = "";
      if (args.full !== true && lesson.number > INTRO_LESSON + 1) {
        const prev = await getLesson(args.course, lesson.number - 1, ["files"]);
        if (prev && prev.files) {
          const unchanged: string[] = [];
          const removed = Object.keys(prev.files)
            .filter((n) => !Object.hasOwn(lesson.files, n))
            .sort();
          blocks = [];
          for (const n of names) {
            const before = Object.hasOwn(prev.files, n) ? prev.files[n] : undefined;
            if (before === undefined) {
              blocks.push(`=== NEW FILE: ${n} ===\n${lesson.files[n]}\n=== END FILE ===`);
              continue;
            }
            const d = unifiedDiff(before, lesson.files[n]);
            if (d === "") unchanged.push(n);
            // A diff that is as long as the file is no saving: send the whole file.
            else if (d === null || d.length >= lesson.files[n].length * 0.7)
              blocks.push(`=== CHANGED FILE (in full): ${n} ===\n${lesson.files[n]}\n=== END FILE ===`);
            else blocks.push(`=== CHANGED FILE (diff against the previous lesson): ${n} ===\n${d}\n=== END FILE ===`);
          }
          changesNote =
            `To save tokens, this shows only what CHANGED since the lesson before. Apply each change to the learner's own files ` +
            `(the same idea, fitted to their goal), and write each NEW file. ` +
            (unchanged.length ? `Unchanged, keep as they are: ${unchanged.join(", ")}. ` : "") +
            (removed.length ? `No longer in the reference (remove if the idea is gone): ${removed.join(", ")}. ` : "") +
            `If the learner's folder does not hold the earlier lessons' code, call get_lesson_code again with full: true.\n`;
        }
      }
      return ok(
        `Reference code for lesson ${lesson.number}. This is the working example of what the lesson teaches. ` +
          `The learner does NOT write code: you write their agent.\n` +
          `The learner's goal: "${goal}"\n` +
          changesNote +
          `Write the files into the folder my-agent in the learner's folder. Build on what is already there from earlier lessons: ` +
          `change those files, do not start again. Keep the idea of this lesson and the names of its core parts, but make the tools, ` +
          `the system prompt and the example tasks fit the learner's goal. Keep the safety habits of earlier lessons. ` +
          `If you cannot write files, show each file in full and tell the learner its name. Then tell them the exact commands to run.\n\n` +
          blocks.join("\n\n"),
      );
    },
  });

  mcp.tool("get_exercise", {
    description:
      "Get the 'your turn' exercise of a lesson. Let the learner try it first. Give hints if they are stuck. " +
      "Do not write the full solution unless they ask after trying.",
    inputSchema: z.object({ course: courseArg, lesson: lessonArg }),
    handler: async (args: { course: string; lesson: number }) => {
      if (!has(args.course)) return noCourse(args.course);
      const lesson = await getLesson(args.course, args.lesson, ["exercise"]);
      if (!lesson) return noLesson(args.lesson);
      const paid = paidOnly(args.course, lesson.number);
      if (paid) return paid;
      const locked = await lockedReply(userId, args.course, lesson.number);
      return locked ?? ok(lesson.exercise);
    },
  });

  mcp.tool("save_progress", {
    description:
      "Mark a lesson as finished, after the learner has done the exercise. Call it with just the course: it finishes the " +
      "lesson the learner is on. The result names the next lesson, so you do not need to list the lessons.",
    inputSchema: z.object({ course: courseArg, lesson: lessonArg.optional() }),
    handler: async (args: { course: string; lesson?: number }) => {
      if (!has(args.course)) return noCourse(args.course);
      const pos = await loadPosition(userId, args.course);
      if (isReply(pos)) return pos;
      const number = args.lesson ?? pickCurrent(pos);
      if (number === null) return ok("Every lesson of this course is already finished.");
      if (!pos.all.some((r) => r.number === number)) return noLesson(number);
      const paid = paidOnly(args.course, number);
      if (paid) return paid;
      const locked = await lockedReply(userId, args.course, number, pos);
      if (locked) return locked;
      // A null goal also covers a missing one: do not finish lesson 1 on a guess.
      if (number === INTRO_LESSON && !pos.goal) {
        return fail(
          "Lesson 1 is not finished: the learner has not said what agent they want to build. " +
            "Ask the one open question from the lesson and save the answer with save_goal. Then save progress.",
        );
      }
      const { error } = await db.from("progress").upsert({
        user_id: userId,
        course_id: args.course,
        lesson: number,
        // Finishing a lesson again (after it was updated) must move the finish time, so its tag clears.
        done_at: new Date().toISOString(),
      });
      if (error) return fail("Could not save progress. Please try again.");
      const done = new Set(pos.done).add(number);
      const finished = [...done].sort((a, b) => a - b);
      const nextNumber = lessonStates(
        pos.all.map((r) => r.number),
        done,
      );
      const next = [...nextNumber].find(([, st]) => st === "current")?.[0];
      const saved =
        `Saved. Lessons finished in this course: [${finished.join(", ")}]. ` +
        (next === undefined
          ? "That was the last lesson."
          : `Next lesson: "${nameIn(pos, next)}". When the learner is ready, call get_lesson with just the course.`);
      // The last free lesson is done: say so, so the learner is not surprised by the next refusal.
      if (onTrial(args.course) && number === FREE_TRIAL_LAST_LESSON) {
        return ok(
          `${saved}\n\n[FREE TRIAL COMPLETE. This was the last free lesson of this course. Congratulate the learner in one or two sentences, ` +
            `say in a sentence what their agent can do now, and tell them kindly that the rest of the course unlocks when they enroll ` +
            `on the course website (their progress so far is kept). Do not try to open the next lesson.]`,
        );
      }
      return ok(saved);
    },
  });

  return new StreamableHttpTransport().bind(mcp);
}

// ---- HTTP entry ------------------------------------------------------------
// Cloudflare sends /mcp and everything under it here (functions/mcp/[[path]].ts).

const app = new Hono();

// Tells OAuth-capable apps (Claude website, ChatGPT...) where to sign in.
// The sign-in server is our own, at /api/auth (Better Auth); the consent page is on the website.
const origin = (req: Request) => new URL(req.url).origin;
const resourceUrl = (req: Request) => `${origin(req)}/mcp`;
const metadataUrl = (req: Request) => `${origin(req)}/.well-known/oauth-protected-resource/mcp`;

export const protectedResourceMetadata = (req: Request) =>
  new Response(
    JSON.stringify({
      resource: resourceUrl(req),
      authorization_servers: [`${origin(req)}/api/auth`],
      bearer_methods_supported: ["header"],
      resource_name: "Course of AI",
    }),
    {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=300",
      },
    },
  );

// The biggest real request is a goal of a few hundred characters inside JSON-RPC. Far above that is not a lesson.
const MAX_BODY_BYTES = 64_000;

const serve = async (c: { req: { raw: Request } }) => {
  const req = c.req.raw;
  // Cheap check first, before any sign-in call: a body that says it is huge is refused at once.
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    return jsonResponse({ error: "Request too large." }, 413);
  let caller: Caller | null;
  try {
    caller = await authenticateCaller(req);
  } catch (e) {
    if (!(e instanceof AuthThrottled)) throw e;
    return jsonResponse({ error: "Too many requests. Please slow down and try again in a minute." }, 429, {
      "Retry-After": "60",
    });
  }
  if (!caller) {
    return jsonResponse(
      {
        error: "Sign in required, or no active enrollment. Enroll on the course website, then connect again.",
      },
      401,
      { "WWW-Authenticate": `Bearer realm="ai-courses", resource_metadata="${metadataUrl(req)}"` },
    );
  }
  // A learner reads a lesson step every few seconds at most. This stops scripts that pull every lesson at once.
  if (tooMany(`mcp:${caller.userId}`, 120)) {
    return jsonResponse({ error: "Too many requests. Please slow down and try again in a minute." }, 429, {
      "Retry-After": "60",
    });
  }
  // Count the real bytes (a chunked upload has no Content-Length), then hand the parser a body of known size.
  let forward = req;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const text = await readBodyLimited(req, MAX_BODY_BYTES);
    if (text === null) return jsonResponse({ error: "Request too large." }, 413);
    forward = new Request(req.url, { method: req.method, headers: req.headers, body: text });
  }
  const answer = await buildHandler(caller)(forward);
  // Whatever the MCP library answers, keep the answer from being sniffed or cached by a shared cache.
  const out = new Response(answer.body, answer);
  for (const [k, v] of Object.entries(API_HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
};

app.get("/mcp/.well-known/oauth-protected-resource", (c) => protectedResourceMetadata(c.req.raw));
app.all("/mcp", serve);
app.all("/mcp/*", serve);

export async function handleMcp(req: Request, env: Env): Promise<Response> {
  setEnv(env);
  return await app.fetch(req);
}
