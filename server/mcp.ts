// The courses MCP server. Streamable HTTP, stateless, protected by OAuth sign-in (our own OAuth server, see betterAuth.ts).
// Endpoint: https://<your-site>/mcp  (a Cloudflare Pages Function, same address as the website)
//
// One key works for every course. Each tool call checks that the learner is
// enrolled in the course it asks about. The one exception is the free trial: lessons 1 and 2 of every
// published course are open to any signed-in learner. Anything else the learner has no plan for
// gives the same answer as a course that does not exist.
import { Hono } from "hono";
import { McpServer, StreamableHttpTransport } from "mcp-lite";
import { z } from "zod";
import { db } from "./db.ts";
import { LEGACY_MCP_PATH, type McpRoute, mcpRoute } from "./categories.ts";
import { loadAccess, lessonAccess } from "./access.ts";
import { AuthThrottled, authenticate } from "./auth.ts";
import { type Env, getEnv, setEnv } from "./env.ts";
import { API_HEADERS, jsonResponse, readBodyLimited } from "./http.ts";
import {
  FREE_TRIAL_LAST_LESSON,
  FREE_TRIAL_LESSONS,
  isFreeLesson,
  lessonStates,
  resumePoint,
  type StateRow,
} from "./order.ts";
import { tooMany } from "./ratelimit.ts";
import { SERVER_INSTRUCTIONS } from "./guide.ts";
import {
  FIVE_STAGE_BRIEF,
  FIVE_STAGE_GUIDE,
  STAGES,
  STAGE_COUNT,
  stageReply,
  stageCount,
} from "./fiveStage.ts";
import { buildMlHandler } from "./mlMcp.ts";
import { buildProHandler } from "./proMcp.ts";
import { DEVELOPER_TOOLS, publishToolMeta } from "./toolMeta.ts";
import {
  MAX_ANSWER_STORED,
  MAX_REPORT_STORED,
  canAdvanceStage,
  cleanWords,
  gateConfig,
} from "./gates.ts";

// Limits on what a tool call may contain. Real lessons are far below these numbers.
const courseArg = z.string().max(64);
// Only an upper bound: a number that is too small gets a friendly message from the tool itself.
const lessonArg = z.number().int().max(10_000);
const stepArg = z.number().int().max(10_000);
// The learner's own words (checked and shortened in gates.ts). Far above the stored length, so a long answer is still an answer.
const wordsArg = z.string().max(5000);

type Reply = { content: { type: "text"; text: string }[]; isError?: boolean };

const ok = (text: string): Reply => ({ content: [{ type: "text", text }] });
const fail = (text: string): Reply => ({
  content: [{ type: "text", text }],
  isError: true,
});

// ---- Who is calling, and which courses are theirs? --------------------------

// `enrolled` = courses the learner has (through a subscription plan, a grant, an earlier purchase, or admin). `trial` = published courses they may
// only sample: lessons 1 to FREE_TRIAL_LAST_LESSON are free, the rest needs a subscription plan that covers the course.
type Caller = { userId: string; enrolled: string[]; trial: string[] };

// "bad_token" = a token WAS sent but is no good: expired, altered, from before the database was reset, or its learner
// no longer exists. The 401 then says error="invalid_token" so the AI app throws the old token away and signs in again,
// instead of staying "connected" with a token that can never work. Plain null = no token, or no course access.
async function authenticateCaller(
  req: Request,
  category: string,
): Promise<Caller | "bad_token" | null> {
  // The only credential is an OAuth access token, issued by our own OAuth server when the learner
  // signs in and clicks Allow. Its signature, issuer, audience and expiry are checked (see betterAuth.ts).
  // This is the one door an OAuth app's token is meant for.
  const user = await authenticate(req, { door: "mcp" });
  if (!user)
    return /^bearer\s+\S/i.test(req.headers.get("authorization") ?? "")
      ? "bad_token"
      : null;
  // Which courses are open to this learner is decided in access.ts, the same place the website asks.
  const access = await loadAccess(user);
  if (!access) return null;
  // Each category has its own MCP server (/<category>/mcp): it shows only the courses of that category. Everything
  // the tools do starts from these two lists, so a course of another category is "not enrolled" here.
  const { data: rows, error } = await db.from("courses").select("id, category");
  if (error) throw new Error(error.message);
  const inCategory = new Set(
    (rows ?? [])
      .filter((r: { category: string }) => r.category === category)
      .map((r: { id: string }) => r.id),
  );
  const enrolled = access.enrolled.filter((id) => inCategory.has(id));
  const trial = access.trial.filter((id) => inCategory.has(id));
  return enrolled.length || trial.length
    ? { userId: user.id, enrolled, trial }
    : null;
}

// ---- Data helpers ----------------------------------------------------------

type LessonRow = {
  number: number;
  title: string;
  header: string;
  steps: string[];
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
  fail(
    `You are not enrolled in a course called '${shown(course)}'. Use my_courses to see your courses.`,
  );
const noLesson = (n: number) =>
  fail(
    `There is no lesson ${n} in this course. Use roadmap to see the lessons.`,
  );

// Where the learner is in a course: every lesson (number + title) and which are done.
type Position = {
  all: { number: number; title: string }[];
  done: Set<number>;
};

async function loadPosition(
  userId: string,
  course: string,
): Promise<Position | Reply> {
  const [{ data: all, error: e1 }, { data: done, error: e2 }] =
    await Promise.all([
      db.from("lessons").select("number, title").eq("course_id", course),
      db
        .from("progress")
        .select("lesson")
        .eq("user_id", userId)
        .eq("course_id", course),
    ]);
  // Fail CLOSED. If the database could not answer, "no rows" must not be read as "nothing is locked".
  if (e1 || e2)
    return fail(
      "The lessons could not be checked right now. Please try again in a moment.",
    );
  return {
    all: (all ?? []) as { number: number; title: string }[],
    done: new Set((done ?? []).map((r: { lesson: number }) => r.lesson)),
  };
}

const isReply = (x: Position | Reply): x is Reply => "content" in x;
const nameIn = (pos: Position, n: number | undefined) =>
  pos.all.find((r) => r.number === n)?.title.replace(/^Lesson \d+:\s*/, "") ??
  "the lesson before it";

const lockedOut = fail(
  "The lesson could not be checked right now. Please try again in a moment.",
);
type StateKey = { userId: string; course: string; lesson: number };

const statesOf = (pos: Position) =>
  lessonStates(
    pos.all.map((r) => r.number),
    pos.done,
  );
// The first lesson that is not done, chosen by the SERVER. null when every lesson is done.
const pickCurrent = (pos: Position): number | null =>
  [...statesOf(pos)].find(([, st]) => st === "current")?.[0] ?? null;

// Lessons are taken in order. Returns an error reply for a locked lesson, else null.
function lockedReply(pos: Position, lesson: number): Reply | null {
  if (statesOf(pos).get(lesson) !== "locked") return null;
  const current = pickCurrent(pos) ?? undefined;
  return fail(
    `The lesson "${nameIn(pos, lesson)}" is locked. Lessons must be done in order. ` +
      `Finish "${nameIn(pos, current)}" first, then "${nameIn(pos, lesson)}" opens. ` +
      `Tell the learner this kindly and offer to continue with "${nameIn(pos, current)}". ` +
      `Refer to lessons by their name, never by their number.`,
  );
}

// After this many hours without activity a lesson reply says the learner is coming back.
const RETURNING_AFTER_HOURS = 6;

// ---- The server (built per request, so every call knows its learner) --------

function buildHandler({ userId, enrolled, trial }: Caller) {
  const mcp = new McpServer({
    name: "ai-courses",
    version: "2.0.0",
    // Plain, small schemas for every AI app: no "$schema" line and no huge default minimum on integers.
    // Some model families (Gemini, small open models) reject or choke on those keywords.
    schemaAdapter: (schema) => {
      const json = z.toJSONSchema(schema as z.ZodType) as Record<
        string,
        unknown
      >;
      delete json.$schema;
      const clean = (node: unknown): void => {
        if (Array.isArray(node)) return node.forEach(clean);
        if (node && typeof node === "object") {
          const o = node as Record<string, unknown>;
          if (o.minimum === -Number.MAX_SAFE_INTEGER) delete o.minimum;
          Object.values(o).forEach(clean);
        }
      };
      clean(json);
      return json;
    },
  });
  publishToolMeta(mcp, DEVELOPER_TOOLS);
  // The MCP initialize reply can carry "instructions" for the AI. mcp-lite (0.8) leaves the field out, so it is added here.
  // AI apps that never call my_courses still get the short rules; they are repeated at the end of every lesson reply.
  {
    type Init = (
      params: unknown,
      ctx: unknown,
    ) => Promise<Record<string, unknown>>;
    const methods = (mcp as unknown as { methods?: Record<string, Init> })
      .methods;
    const init = methods?.initialize;
    if (methods && init) {
      methods.initialize = async (params, ctx) => ({
        ...(await init(params, ctx)),
        instructions: SERVER_INSTRUCTIONS,
      });
    }
  }
  // The lesson locks (gates.ts). GATES=off in the environment switches them all off.
  const gates = gateConfig(getEnv());

  const textOf = (r: Reply) => r.content[0]?.text ?? "";
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const tool = (name: string, def: any) => mcp.tool(name, def);

  // A course is reachable when it is owned or open for the free trial.
  const has = (course: string) =>
    enrolled.includes(course) || trial.includes(course);
  const onTrial = (course: string) =>
    !enrolled.includes(course) && trial.includes(course);
  // Trial learners may not go past the free lessons. Same message everywhere, so the AI can tell the learner kindly.
  const paidOnly = (course: string, lesson: number): Reply | null =>
    lessonAccess({ enrolled, trial }, course, lesson) === "paid_only"
      ? fail(
          `That lesson is not part of the free trial (the free trial covers only the first ${FREE_TRIAL_LESSONS} lessons of this course). ` +
            `Say that the rest needs a subscription plan that includes this course, managed in their Course of AI account. ` +
            `Do not sell or promote a plan. Offer to continue with the free lessons. Refer to lessons by their name, never by their number.`,
        )
      : null;

  // ---- Question-led lessons: one stage at a time (fiveStage.ts) ---------------
  type StageLesson = {
    number: number;
    title: string;
    header: string;
    steps: string[];
  };
  type StageRow = {
    last_step: number;
    total_steps: number;
    max_step: number;
    phase_at: string | null;
    updated_at?: string;
  };
  const stageRow = async (k: StateKey): Promise<StageRow | null | Reply> => {
    const { data, error } = await db
      .from("lesson_state")
      .select("last_step, total_steps, max_step, phase_at, updated_at")
      .eq("user_id", k.userId)
      .eq("course_id", k.course)
      .eq("lesson", k.lesson)
      .maybeSingle();
    if (error) return lockedOut;
    const row = data as StageRow | null;
    // A row left by the older flow of this lesson counts as not started.
    return row && (row.total_steps === STAGE_COUNT || row.total_steps === 1)
      ? row
      : null;
  };
  const isFail = (x: unknown): x is Reply =>
    !!x && typeof x === "object" && "content" in x;

  async function openStage(
    course: string,
    lesson: StageLesson,
    asked: number | undefined,
    finished: boolean,
  ): Promise<Reply> {
    const key = { userId, course, lesson: lesson.number };
    const row = finished ? null : await stageRow(key);
    if (isFail(row)) return row;
    const count = stageCount(lesson.header);
    const reached = row?.max_step ?? 1;
    // a lesson that became shorter (an overview) may have a saved stage past its end
    const stage = asked ?? Math.min(row?.last_step ?? 1, count);
    if (stage < 1 || stage > count)
      return fail(
        `Lesson ${lesson.number} has ${count} stages. Ask for a step from 1 to ${count}.`,
      );
    if (!finished && !gates.off && stage > reached)
      return fail(
        `That stage is locked. Ask the current stage's question, WAIT for the learner's reply, then call next_stage.`,
      );
    if (!finished && (!row || row.last_step !== stage)) {
      const now = new Date().toISOString();
      const { error } = await db.from("lesson_state").upsert({
        user_id: userId,
        course_id: course,
        lesson: lesson.number,
        last_step: stage,
        total_steps: count,
        max_step: Math.max(reached, stage),
        updated_at: now,
        ...(row
          ? {}
          : {
              phase: "explain",
              phase_at: now,
              asked_at: null,
              check_answer: null,
              run_report: null,
            }),
      });
      if (error) return lockedOut;
    }
    const notes: string[] = [];
    if (finished)
      notes.push(
        `[Review of a finished lesson: nothing is saved. For the next stage call open_lesson with lesson ${lesson.number} and step ${Math.min(stage + 1, count)}; do not call next_stage.]`,
      );
    else if (
      row?.updated_at &&
      Date.now() - Date.parse(row.updated_at) >=
        RETURNING_AFTER_HOURS * 3_600_000
    )
      notes.push(
        `[Returning learner: say in one sentence that they stopped at the ${STAGES[stage - 1]} stage of this lesson, then continue.]`,
      );
    notes.push(
      stageReply(
        lesson.title,
        lesson.header,
        lesson.steps[stage - 1] ?? "",
        stage,
      ),
    );
    return ok(notes.join("\n\n"));
  }

  tool("next_stage", {
    description:
      "For question-led courses: records the learner's reply to the current stage and returns the next stage. After the last stage it marks the lesson finished and returns the next lesson. learner_reply is the learner's own reply and must not contain passwords or API keys.",
    inputSchema: z.object({ course: courseArg, learner_reply: wordsArg }),
    handler: async (args: { course: string; learner_reply: string }) => {
      if (!has(args.course)) return noCourse(args.course);
      const pos = await loadPosition(userId, args.course);
      if (isReply(pos)) return pos;
      const number = pickCurrent(pos);
      if (number === null)
        return ok("Every lesson of this course is already finished.");
      const paid = paidOnly(args.course, number);
      if (paid) return paid;
      const lesson = await getLesson(args.course, number, [
        "title",
        "header",
        "steps",
      ]);
      if (!lesson) return noLesson(number);
      const key = { userId, course: args.course, lesson: number };
      const row = await stageRow(key);
      if (isFail(row)) return row;
      if (!row)
        return fail(
          "This lesson has not been opened yet. Call open_lesson with just the course, then ask its question.",
        );
      const reached = row.max_step;
      const gate = canAdvanceStage(
        reached,
        row.phase_at,
        Date.now(),
        args.learner_reply,
        gates,
      );
      if (!gate.ok) return fail(gate.message);
      const now = new Date().toISOString();
      if (reached < stageCount(lesson.header)) {
        // max_step is part of the filter, so two calls at once cannot skip a stage.
        const { error } = await db
          .from("lesson_state")
          .update({
            last_step: reached + 1,
            max_step: reached + 1,
            phase_at: now,
            updated_at: now,
            ...(reached === 2
              ? {
                  check_answer: cleanWords(
                    args.learner_reply,
                    MAX_ANSWER_STORED,
                  ),
                }
              : {}),
          })
          .eq("user_id", userId)
          .eq("course_id", args.course)
          .eq("lesson", number)
          .eq("max_step", reached);
        if (error) return lockedOut;
        return ok(
          stageReply(
            lesson.title,
            lesson.header,
            lesson.steps[reached] ?? "",
            reached + 1,
          ),
        );
      }
      const { error: e1 } = await db
        .from("lesson_state")
        .update({
          run_report: cleanWords(args.learner_reply, MAX_REPORT_STORED),
          updated_at: now,
        })
        .eq("user_id", userId)
        .eq("course_id", args.course)
        .eq("lesson", number);
      const { error: e2 } = await db.from("progress").upsert({
        user_id: userId,
        course_id: args.course,
        lesson: number,
        done_at: now,
      });
      if (e1 || e2) return fail("Could not save progress. Please try again.");
      if (onTrial(args.course) && number === FREE_TRIAL_LAST_LESSON)
        return ok(
          "Saved. [FREE TRIAL COMPLETE. React to their 'why' in one sentence, congratulate them, then say once that the remaining lessons need a subscription plan that includes this course, and that their progress is kept. Do not sell or promote a plan, and do not name prices.]",
        );
      const done = new Set(pos.done).add(number);
      const next = [
        ...lessonStates(
          pos.all.map((r) => r.number),
          done,
        ),
      ].find(([, st]) => st === "current")?.[0];
      if (next === undefined)
        return ok(
          "Saved. That was the last lesson. React to their 'why' in one sentence and congratulate them.",
        );
      const lead = `Saved. [React to their 'why' in one sentence: confirm it or correct it kindly. Then start "${nameIn(pos, next)}" below.]`;
      const paidNext = paidOnly(args.course, next);
      if (paidNext) return paidNext;
      const following = await getLesson(args.course, next, [
        "title",
        "header",
        "steps",
      ]);
      if (!following) return noLesson(next);
      const opened = await openStage(args.course, following, undefined, false);
      return opened.isError
        ? opened
        : ok(`${lead}\n\n--- NEXT LESSON ---\n${textOf(opened)}`);
    },
  });

  tool("my_courses", {
    description:
      "Lists the learner's Course of AI courses with progress and resume point, and returns the teaching guide. Use at the start of a learning session. Set brief to true for a short version of the guide.",
    inputSchema: z.object({ brief: z.boolean().optional() }),
    handler: async (args?: { brief?: boolean }) => {
      const reachable = [...enrolled, ...trial];
      const [
        { data: courses },
        { data: lessons },
        { data: done },
        { data: saved },
      ] = await Promise.all([
        db
          .from("courses")
          .select("id, title, description")
          .in("id", reachable)
          .order("sort"),
        db
          .from("lessons")
          .select("course_id, number, title")
          .in("course_id", reachable),
        db
          .from("progress")
          .select("course_id, lesson")
          .eq("user_id", userId)
          .in("course_id", reachable),
        db
          .from("lesson_state")
          .select("course_id, lesson, last_step, total_steps")
          .eq("user_id", userId)
          .in("course_id", reachable),
      ]);
      const count = (rows: { course_id: string }[] | null, id: string) =>
        (rows ?? []).filter((r) => r.course_id === id).length;
      const resumeLine = (id: string) => {
        const own = (
          (lessons ?? []) as {
            course_id: string;
            number: number;
            title: string;
          }[]
        ).filter((l) => l.course_id === id);
        const states = lessonStates(
          own.map((l) => l.number),
          new Set(
            (done ?? [])
              .filter((r: { course_id: string }) => r.course_id === id)
              .map((r: { lesson: number }) => r.lesson),
          ),
        );
        const r = resumePoint(
          (saved ?? []).filter(
            (x: { course_id: string; total_steps: number }) =>
              x.course_id === id && x.total_steps === STAGE_COUNT,
          ),
          states,
        );
        if (r)
          return `\n  Resume: lesson ${r.lesson}, stage ${r.step} of ${r.total} (${STAGES[r.step - 1]})`;
        const nextNo = [...states].find(([, st]) => st === "current")?.[0];
        const nextTitle = own.find((l) => l.number === nextNo)?.title;
        return nextTitle
          ? `\n  Next lesson: ${nextTitle.replace(/^Lesson \d+:\s*/, "")}`
          : "";
      };
      const list = (courses ?? [])
        .map(
          (c: { id: string; title: string; description: string }) =>
            `- ${c.id}: ${c.title} [${count(done, c.id)} of ${count(lessons, c.id)} lessons done]${trial.includes(c.id) ? ` [FREE TRIAL: the first ${FREE_TRIAL_LESSONS} lessons only. The rest needs a subscription plan that includes this course]` : ""}\n  ${c.description}${resumeLine(c.id)}`,
        )
        .join("\n");
      return ok(
        `${args?.brief === true ? FIVE_STAGE_BRIEF : FIVE_STAGE_GUIDE}\n\n---\nThe learner's courses (use the id before the colon as 'course'):\n${list || "(none)"}`,
      );
    },
  });

  tool("roadmap", {
    description:
      "Lists the lessons of one course and shows which are done, current or locked.",
    inputSchema: z.object({ course: courseArg }),
    handler: async (args: { course: string }) => {
      if (!has(args.course)) return noCourse(args.course);
      const pos = await loadPosition(userId, args.course);
      if (isReply(pos)) return pos;
      const { data: saved } = await db
        .from("lesson_state")
        .select("lesson, last_step, total_steps")
        .eq("user_id", userId)
        .eq("course_id", args.course);
      const states = statesOf(pos);
      const stopped = resumePoint(
        ((saved ?? []) as StateRow[]).filter(
          (r) => r.total_steps === STAGE_COUNT,
        ),
        states,
      );
      const label = {
        done: "done",
        current: "not done, study this next",
        locked: "locked",
      } as const;
      return ok(
        [...pos.all]
          .sort((a, b) => a.number - b.number)
          .map((l) => {
            if (onTrial(args.course) && !isFreeLesson(l.number))
              return `${l.title} [not in the free trial: needs a plan that includes this course]`;
            const where =
              stopped && stopped.lesson === l.number
                ? `, stopped at stage ${stopped.step} of ${stopped.total}`
                : "";
            return `${l.title} [${label[states.get(l.number)!]}${where}]`;
          })
          .join("\n"),
      );
    },
  });

  tool("open_lesson", {
    description:
      "Returns the current stage of a lesson and records where the learner is. Without lesson or step, it resumes the learner's current lesson. Lessons open in order; a lesson number reviews a finished lesson.",
    inputSchema: z.object({
      course: courseArg,
      lesson: lessonArg.optional(),
      step: stepArg.optional(),
    }),
    handler: async (args: {
      course: string;
      lesson?: number;
      step?: number;
    }) => {
      if (!has(args.course)) return noCourse(args.course);
      const pos = await loadPosition(userId, args.course);
      if (isReply(pos)) return pos;
      const number = args.lesson ?? pickCurrent(pos);
      if (number === null)
        return ok(
          "Every lesson of this course is finished. Congratulate the learner in one or two sentences and ask if they want to review a lesson or study another course.",
        );
      const lesson = await getLesson(args.course, number, [
        "title",
        "header",
        "steps",
      ]);
      if (!lesson) return noLesson(number);
      const paid = paidOnly(args.course, number);
      if (paid) return paid;
      const locked = lockedReply(pos, number);
      if (locked) return locked;
      return openStage(args.course, lesson, args.step, pos.done.has(number));
    },
  });

  return new StreamableHttpTransport().bind(mcp);
}

// ---- HTTP entry ------------------------------------------------------------
// Cloudflare sends /<category>/mcp (and the old /mcp) and everything under them here (functions/[category]/mcp/[[path]].ts).

const app = new Hono();

// Tells OAuth-capable apps (Claude website, ChatGPT...) where to sign in.
// The sign-in server is our own, at /api/auth (Better Auth); the consent page is on the website.
const origin = (req: Request) => new URL(req.url).origin;
const notFound = () =>
  jsonResponse({ error: "There is no MCP server at this address." }, 404);
// Which MCP address is this request about? /developer/mcp (also /developer/mcp/anything) or the old /mcp.
const routeOf = (req: Request) => mcpRoute(new URL(req.url).pathname);
const resourceUrl = (req: Request, route: McpRoute) =>
  `${origin(req)}${route.resourcePath}`;
const metadataUrl = (req: Request, route: McpRoute) =>
  `${origin(req)}/.well-known/oauth-protected-resource${route.resourcePath}`;

// The sign-in discovery document (RFC 9728) of ONE MCP address. It is served at
//   /.well-known/oauth-protected-resource/<category>/mcp   (the standard place)
//   /<category>/mcp/.well-known/oauth-protected-resource
// and /.well-known/oauth-protected-resource alone describes the default category.
export const protectedResourceMetadata = (req: Request) => {
  const path = new URL(req.url).pathname;
  const prefix = "/.well-known/oauth-protected-resource";
  const own = path.startsWith(prefix)
    ? path.slice(prefix.length)
    : path.replace(/\/\.well-known\/oauth-protected-resource$/, "");
  const route =
    own === "" || own === "/" ? mcpRoute(LEGACY_MCP_PATH) : mcpRoute(own);
  if (!route) return notFound();
  return protectedResourceFor(req, route);
};

const protectedResourceFor = (req: Request, route: McpRoute) =>
  new Response(
    JSON.stringify({
      resource: resourceUrl(req, route),
      authorization_servers: [`${origin(req)}/api/auth`],
      // offline_access: the app gets a refresh token, so no new sign-in every 30 minutes.
      scopes_supported: ["openid", "profile", "email", "offline_access"],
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
  const route = routeOf(req);
  if (!route) return notFound();
  // Cheap check first, before any sign-in call: a body that says it is huge is refused at once.
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    return jsonResponse({ error: "Request too large." }, 413);
  let caller: Caller | "bad_token" | null;
  try {
    caller = await authenticateCaller(req, route.category);
  } catch (e) {
    if (!(e instanceof AuthThrottled)) throw e;
    return jsonResponse(
      {
        error: "Too many requests. Please slow down and try again in a minute.",
      },
      429,
      {
        "Retry-After": "60",
      },
    );
  }
  if (!caller) {
    return jsonResponse(
      {
        error:
          "Sign in required, or no active subscription for these courses. Sign in to your Course of AI account, then connect again.",
      },
      401,
      {
        "WWW-Authenticate": `Bearer realm="ai-courses", resource_metadata="${metadataUrl(req, route)}"`,
      },
    );
  }
  if (caller === "bad_token") {
    return jsonResponse(
      { error: "Your sign-in is no longer valid. Sign in again to reconnect." },
      401,
      {
        "WWW-Authenticate":
          `Bearer realm="ai-courses", error="invalid_token", ` +
          `error_description="The access token is expired, revoked or unknown", resource_metadata="${metadataUrl(req, route)}"`,
      },
    );
  }
  // A learner reads a lesson step every few seconds at most. This stops scripts that pull every lesson at once.
  if (tooMany(`mcp:${caller.userId}`, 120)) {
    return jsonResponse(
      {
        error: "Too many requests. Please slow down and try again in a minute.",
      },
      429,
      {
        "Retry-After": "60",
      },
    );
  }
  // Count the real bytes (a chunked upload has no Content-Length), then hand the parser a body of known size.
  let forward = req;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const text = await readBodyLimited(req, MAX_BODY_BYTES);
    if (text === null)
      return jsonResponse({ error: "Request too large." }, 413);
    forward = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      body: text,
    });
  }
  // The professional category has its own tools and teaching rules (proMcp.ts).
  // The ml-dl-engineer category has its own tools and teaching rules too (mlMcp.ts).
  const build =
    route.category === "professional"
      ? buildProHandler
      : route.category === "ml-dl-engineer"
        ? buildMlHandler
        : buildHandler;
  const answer = await build(caller)(forward);
  // Whatever the MCP library answers, keep the answer from being sniffed or cached by a shared cache.
  const out = new Response(answer.body, answer);
  for (const [k, v] of Object.entries(API_HEADERS))
    if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
};

app.get("/mcp/.well-known/oauth-protected-resource", (c) =>
  protectedResourceMetadata(c.req.raw),
);
app.get("/:category/mcp/.well-known/oauth-protected-resource", (c) =>
  protectedResourceMetadata(c.req.raw),
);
// The old address /mcp keeps working (it means the default category), so apps that connected before categories still do.
app.all("/mcp", serve);
app.all("/mcp/*", serve);
app.all("/:category/mcp", serve);
app.all("/:category/mcp/*", serve);

export async function handleMcp(req: Request, env: Env): Promise<Response> {
  setEnv(env);
  return await app.fetch(req);
}
