// What the Claude and ChatGPT app directories require for every tool: a title and safety annotations.
// mcp-lite (0.8) does not send `annotations` in tools/list, so they are added here, in one place.
type ToolMeta = {
  title: string;
  annotations: {
    readOnlyHint: boolean;
    destructiveHint: boolean;
    openWorldHint: boolean;
  };
};

// Every tool works only on this learner's own courses and progress, so openWorldHint is always false.
const meta = (
  title: string,
  readOnlyHint: boolean,
  destructiveHint = false,
): ToolMeta => ({
  title,
  annotations: { readOnlyHint, destructiveHint, openWorldHint: false },
});
const read = (title: string) => meta(title, true);
const write = (title: string) => meta(title, false);
/** Replaces something the learner saved before. */
const overwrite = (title: string) => meta(title, false, true);

export const DEVELOPER_TOOLS: Record<string, ToolMeta> = {
  my_courses: read("My courses"),
  set_dream_agent: overwrite("Save project goal"),
  roadmap: read("Course roadmap"),
  open_lesson: write("Open lesson"),
  get_code: write("Get lesson code"),
  check_project: read("Check project files"),
  ask_question: write("Get understanding question"),
  check_answer: write("Record answer"),
  check_run: write("Record run result"),
  mark_done: write("Mark lesson done"),
  unlock_code: write("Unlock lesson code"),
  more_code: read("Next part of lesson code"),
  ship_and_next: overwrite("Finish lesson and continue"),
};

export const PRO_TOOLS: Record<string, ToolMeta> = {
  my_courses: read("My courses"),
  set_work_profile: overwrite("Save work profile"),
  roadmap: read("Course roadmap"),
  open_lesson: write("Open lesson"),
  ask_question: write("Get understanding question"),
  start_practice: write("Start practice exercise"),
  review_work: write("Review exercise work"),
  finish_and_next: write("Finish lesson"),
  more_content: read("Next part of lesson"),
};

export const ML_TOOLS: Record<string, ToolMeta> = {
  my_courses: read("My courses"),
  roadmap: read("Course roadmap"),
  open_lesson: write("Open lesson"),
  next_step: write("Next lesson step"),
  finish_and_next: write("Finish lesson"),
  more_content: read("Next part of lesson"),
};

type List = (
  params: unknown,
  ctx: unknown,
) => Promise<{ tools: { name: string }[] }>;

/** Add the title and annotations of each tool to the tools/list reply of one server. */
export function publishToolMeta(
  server: unknown,
  table: Record<string, ToolMeta>,
): void {
  const methods = (server as { methods?: Record<string, List> }).methods;
  const list = methods?.["tools/list"];
  if (!methods || !list) return;
  methods["tools/list"] = async (params, ctx) => {
    const reply = await list(params, ctx);
    return {
      ...reply,
      tools: reply.tools.map((t) => ({ ...t, ...table[t.name] })),
    };
  };
}
