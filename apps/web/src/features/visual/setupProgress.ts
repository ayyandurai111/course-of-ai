// How far a learner got in "add the course to your AI app", remembered in this browser per category. We cannot see
// inside their app, so a step counts as done when they press its button.
export type Setup = { tool: string; done: number }; // done: 0 nothing, 1 added, 2 allowed (ready)

export const READY = 2;

export function readSetup(raw: string | null, tools: string[]): Setup {
  try {
    const v = JSON.parse(raw ?? "") as Partial<Setup>;
    if (v.tool && tools.includes(v.tool))
      return {
        tool: v.tool,
        done: Math.min(READY, Math.max(0, Number(v.done) || 0)),
      };
  } catch {
    /* nothing saved, or something unreadable */
  }
  return { tool: tools[0]!, done: 0 };
}
