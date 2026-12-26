// The MCP server of the "ml-dl-engineer" category (/ml-dl-engineer/mcp). Same sign-in, plans, free trial and progress tables
// as the developer server in mcp.ts, but there is no project folder and no code to write: the AI teaches machine learning,
// deep learning and their maths in four steps, and the last step is a code snippet the learner may run in Google Colab.
//
// The four lock phases of lesson_state are the four steps: explain = 1 concept, understood = 2 math,
// coded = 3 questions and answers, verified = 4 code. next_step moves from one to the next.
import { McpServer, StreamableHttpTransport } from "mcp-lite";
import { z } from "zod";
import { db } from "./db.ts";
import { getEnv } from "./env.ts";
import { lessonAccess } from "./access.ts";
import { FREE_TRIAL_LAST_LESSON, lessonStates } from "./order.ts";
import {
  MAX_ANSWER_STORED,
  MIN_ANSWER_CHARS,
  MIN_ASK_CHARS,
  cleanWords,
  gateConfig,
  toState,
  type Phase,
} from "./gates.ts";
import { paginate } from "./paging.ts";
import { ML_GUIDE, ML_INSTRUCTIONS, ML_STANDING } from "./mlGuide.ts";

export const ML_STEPS = 4;

type Caller = { userId: string; enrolled: string[]; trial: string[] };
type Reply = { content: { type: "text"; text: string }[]; isError?: boolean };
const ok = (text: string): Reply => ({ content: [{ type: "text", text }] });
const fail = (text: string): Reply => ({
  content: [{ type: "text", text }],
  isError: true,
});
const DOWN = "The lesson could not be checked right now. Please try again.";

type Lesson = {
  number: number;
  title: string;
  header: string;
  steps: string[];
};
type Place = {
  all: { number: number; title: string }[];
  done: Set<number>;
  current: number | null;
};

const PHASES: Phase[] = ["explain", "understood", "coded", "verified"];
const stepOf = (phase: Phase) => PHASES.indexOf(phase) + 1;

const partNote = (part: number, total: number) =>
  part < total
    ? `\n\n[Part ${part} of ${total}. Call more_content with part: ${part + 1} now, before you answer.]`
    : "";

const courseArg = z.string().max(64);
const words = z.string().max(20_000);
const name = (title: string) => title.replace(/^Lesson \d+:\s*/, "");
const plain = (text: string) => cleanWords(text, Number.MAX_SAFE_INTEGER);

// What the AI is told to do after teaching each step (private, in square brackets).
const AFTER: Record<Phase, string> = {
  explain:
    "[Teach ALL of this step completely and in detail: every term with its own explanation, using the lesson's data and tables. Then STOP. When the learner replies, call next_step(course, learner_reply).]",
  understood:
    "[Teach in this order: the formula, then every symbol (name, what it does, its number example, how a Greek letter is read), then the worked calculation row by row. Never skip a row. Then STOP. When the learner replies, call next_step(course, learner_reply).]",
  coded:
    "[Ask the questions ONE AT A TIME with their options. The right answers are private: never show them before the learner answers. A wrong pick: one small hint first. When all are answered, call next_step(course, learner_reply) with THEIR answers.]",
  verified:
    "[Give the code snippet exactly as written in ONE code block, for Google Colab (colab.research.google.com, a new notebook, paste into one cell, press run). It is optional: they may run it or go on. Never make it a file, never ask for the output. Then call finish_and_next(course).]",
};

export function buildMlHandler({ userId, enrolled, trial }: Caller) {
  const gates = gateConfig(getEnv());
  const mcp = new McpServer({
    name: "ml-dl-engineer-courses",
    version: "1.0.0",
    schemaAdapter: (schema) => {
      const json = z.toJSONSchema(schema as z.ZodType) as Record<
        string,
        unknown
      >;
      delete json.$schema;
      return json;
    },
  });
  // mcp-lite leaves "instructions" out of the initialize reply, so it is added here (same as mcp.ts).
  {
    type Init = (p: unknown, c: unknown) => Promise<Record<string, unknown>>;
    const methods = (mcp as unknown as { methods?: Record<string, Init> })
      .methods;
    const init = methods?.initialize;
    if (methods && init)
      methods.initialize = async (p, c) => ({
        ...(await init(p, c)),
        instructions: ML_INSTRUCTIONS,
      });
  }

  const has = (course: string) =>
    enrolled.includes(course) || trial.includes(course);

  async function place(course: string): Promise<Place | Reply> {
    if (!has(course))
      return fail(
        "That course is not open to this learner. Use my_courses to see the courses.",
      );
    const [a, d] = await Promise.all([
      db.from("lessons").select("number, title").eq("course_id", course),
      db
        .from("progress")
        .select("lesson")
        .eq("user_id", userId)
        .eq("course_id", course),
    ]);
    // Fail CLOSED: an unreadable database must not look like "nothing is locked".
    if (a.error || d.error) return fail(DOWN);
    const all = (a.data ?? []) as Place["all"];
    const done = new Set<number>(
      (d.data ?? []).map((r: { lesson: number }) => r.lesson),
    );
    const states = lessonStates(
      all.map((r) => r.number),
      done,
    );
    return {
      all,
      done,
      current: [...states].find(([, s]) => s === "current")?.[0] ?? null,
    };
  }
  const isReply = <T extends object>(x: T | Reply): x is Reply =>
    "content" in x;

  // The current lesson with its lock state. Every lesson tool starts here.
  async function current(course: string) {
    const p = await place(course);
    if (isReply(p)) return p;
    if (p.current === null)
      return ok(
        "Every lesson of this course is finished. Congratulate the learner and offer a review.",
      );
    if (lessonAccess({ enrolled, trial }, course, p.current) === "paid_only")
      return fail(
        "The free lessons are finished. Recommend once, kindly, a subscription plan that includes this course (Pricing page of the website). Progress is kept. Never invent a price or discount.",
      );
    const { data: lesson } = await db
      .from("lessons")
      .select("number, title, header, steps")
      .eq("course_id", course)
      .eq("number", p.current)
      .maybeSingle();
    if (!lesson) return fail(DOWN);
    const { data: row, error } = await db
      .from("lesson_state")
      .select("phase, phase_at, max_step")
      .eq("user_id", userId)
      .eq("course_id", course)
      .eq("lesson", p.current)
      .maybeSingle();
    if (error) return fail(DOWN);
    return { p, lesson: lesson as Lesson, state: toState(row), saved: !!row };
  }

  async function save(
    course: string,
    lesson: number,
    patch: Record<string, unknown>,
  ): Promise<Reply | null> {
    const { error } = await db.from("lesson_state").upsert({
      user_id: userId,
      course_id: course,
      lesson,
      total_steps: ML_STEPS,
      updated_at: new Date().toISOString(),
      ...patch,
    });
    return error ? fail(DOWN) : null;
  }

  const waited = (since: string | null, seconds: number) =>
    gates.off || (!!since && Date.now() - Date.parse(since) >= seconds * 1000);

  // The text of the step the learner is on. Built from the lock phase, so more_content can rebuild it.
  function content(lesson: Lesson, phase: Phase): string {
    const title = `# ${name(lesson.title)}\n[Show this title as a heading.]`;
    const at = stepOf(phase);
    return [
      title,
      at === 1 ? lesson.header : "",
      `Step ${at} of ${ML_STEPS}`,
      lesson.steps[at - 1] ?? "",
      AFTER[phase],
      ML_STANDING,
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  const firstPart = (text: string) => {
    const parts = paginate(text);
    return ok(parts[0] + partNote(1, parts.length));
  };

  async function open(course: string): Promise<Reply> {
    const c = await current(course);
    if (isReply(c)) return c;
    const { lesson, state, saved } = c;
    // The reading clock starts when step 1 is served. A lesson in a later phase just resumes.
    if (state.phase === "explain") {
      const bad = await save(course, lesson.number, {
        phase: "explain",
        phase_at: new Date().toISOString(),
        max_step: 1,
        last_step: 1,
      });
      if (bad) return bad;
    } else if (!saved) return fail(DOWN);
    return firstPart(content(lesson, state.phase));
  }

  type Def = {
    description: string;
    inputSchema: z.ZodType;
    annotations?: Record<string, boolean>;
    handler: (args: never) => Promise<Reply>;
  };
  const tool = (n: string, def: Def) =>
    (mcp as unknown as { tool: (n: string, d: Def) => void }).tool(n, def);
  const readOnly = { readOnlyHint: true };

  tool("my_courses", {
    description:
      "Use this first in every new chat about the course. Returns the learner's courses, progress and the teaching rules. Pass brief: true if you already hold the rules.",
    inputSchema: z.object({ brief: z.boolean().optional() }),
    annotations: readOnly,
    handler: async ({ brief }: { brief?: boolean }) => {
      const reachable = [...enrolled, ...trial];
      const { data } = await db
        .from("courses")
        .select("id, title, description")
        .in("id", reachable)
        .order("sort");
      const lines: string[] = [];
      for (const c of (data ?? []) as { id: string; title: string }[]) {
        const p = await place(c.id);
        if (isReply(p)) return p;
        const at = p.all.find((r) => r.number === p.current);
        lines.push(
          `- ${c.title} (course id: ${c.id})${enrolled.includes(c.id) ? "" : " [free trial]"}: ${p.done.size} of ${p.all.length} lessons done. ` +
            `${at ? `Now: ${name(at.title)}.` : "Finished."}`,
        );
      }
      return ok(
        `${brief ? ML_STANDING : ML_GUIDE}\n\nCourses:\n${lines.join("\n")}`,
      );
    },
  });

  tool("roadmap", {
    description:
      "Use this when the learner asks what the course contains or where they are.",
    inputSchema: z.object({ course: courseArg }),
    annotations: readOnly,
    handler: async ({ course }: { course: string }) => {
      const p = await place(course);
      if (isReply(p)) return p;
      return ok(
        [...p.all]
          .sort((x, y) => x.number - y.number)
          .map(
            (l) =>
              `${p.done.has(l.number) ? "[done]" : l.number === p.current ? "[now]" : "[locked]"} ${name(l.title)}`,
          )
          .join("\n"),
      );
    },
  });

  tool("open_lesson", {
    description:
      "Use this to start or resume the lesson the learner is on. The server picks the lesson and the step. Give lesson only to review a finished one.",
    inputSchema: z.object({
      course: courseArg,
      lesson: z.number().int().max(10_000).optional(),
    }),
    handler: async (a: { course: string; lesson?: number }) => {
      if (a.lesson === undefined) return open(a.course);
      const p = await place(a.course);
      if (isReply(p)) return p;
      if (a.lesson === p.current) return open(a.course);
      if (!p.done.has(a.lesson))
        return fail("That lesson is locked. Lessons are done in order.");
      const { data } = await db
        .from("lessons")
        .select("number, title, header, steps")
        .eq("course_id", a.course)
        .eq("number", a.lesson)
        .maybeSingle();
      if (!data) return fail(DOWN);
      const l = data as Lesson;
      // A finished lesson is a review: everything, no locks.
      return ok(
        paginate([`# ${name(l.title)} (review)`, ...l.steps].join("\n\n"))[0],
      );
    },
  });

  tool("next_step", {
    description:
      "Use this after you taught the current step and the learner replied. Pass the learner's own words (in the questions step: their answers). Returns the next step: concept, then math, then questions, then code.",
    inputSchema: z.object({ course: courseArg, learner_reply: words }),
    handler: async (a: { course: string; learner_reply: string }) => {
      const c = await current(a.course);
      if (isReply(c)) return c;
      const { phase } = c.state;
      // Already at the code step: resume it.
      if (phase === "verified") return firstPart(content(c.lesson, "verified"));
      if (!waited(c.state.phase_at, gates.minExplainSeconds))
        return fail(
          "Too early. Teach the step completely and WAIT for the learner's real reply.",
        );
      const need = phase === "coded" ? MIN_ANSWER_CHARS : MIN_ASK_CHARS;
      if (!gates.off && plain(a.learner_reply).length < need)
        return fail(
          phase === "coded"
            ? "Pass the learner's own answers to the questions."
            : "Pass the learner's own reply.",
        );
      const next = PHASES[PHASES.indexOf(phase) + 1]!;
      const bad = await save(a.course, c.lesson.number, {
        phase: next,
        phase_at: new Date().toISOString(),
        max_step: stepOf(next),
        last_step: stepOf(next),
        ...(phase === "coded"
          ? { check_answer: cleanWords(a.learner_reply, MAX_ANSWER_STORED) }
          : {}),
      });
      if (bad) return bad;
      return firstPart(content(c.lesson, next));
    },
  });

  tool("finish_and_next", {
    description:
      "Use this after you gave the code step. The code is optional for the learner: no report is needed. Saves progress; then call open_lesson for the next lesson.",
    inputSchema: z.object({ course: courseArg }),
    handler: async (a: { course: string }) => {
      const c = await current(a.course);
      if (isReply(c)) return c;
      if (!gates.off && c.state.phase !== "verified")
        return fail(
          "Not finished: the learner has not been through all four steps yet. Call next_step.",
        );
      const { error } = await db.from("progress").upsert({
        user_id: userId,
        course_id: a.course,
        lesson: c.lesson.number,
        done_at: new Date().toISOString(),
      });
      if (error) return fail("Could not save progress. Please try again.");
      if (
        !enrolled.includes(a.course) &&
        c.lesson.number === FREE_TRIAL_LAST_LESSON
      )
        return ok(
          "Saved. FREE TRIAL COMPLETE. Congratulate the learner and recommend once a plan that includes this course (Pricing page of the website). Never invent a price.",
        );
      return ok(
        "Saved. Congratulate in one short sentence, then call open_lesson for the next lesson.",
      );
    },
  });

  tool("more_content", {
    description:
      "Use this when a reply says it has more parts. Pass the part number it names.",
    inputSchema: z.object({
      course: courseArg,
      part: z.number().int().min(1).max(100),
    }),
    annotations: readOnly,
    handler: async (a: { course: string; part: number }) => {
      const c = await current(a.course);
      if (isReply(c)) return c;
      const parts = paginate(content(c.lesson, c.state.phase));
      return a.part > parts.length
        ? fail(`There are only ${parts.length} parts.`)
        : ok(parts[a.part - 1] + partNote(a.part, parts.length));
    },
  });

  return new StreamableHttpTransport().bind(mcp);
}
