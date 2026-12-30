// Each category learns in its own way (see server/mcp.ts, proMcp.ts and mlMcp.ts). Claude and ChatGPT are the
// recommended apps for all of them. AI engineers can also connect a coding app from the Connect page.
export type ChatCategory = "professional" | "ml-dl-engineer";

export const isChatCategory = (c: string): c is ChatCategory =>
  c === "professional" || c === "ml-dl-engineer";

// The first message a learner sends. It asks for "my current lesson": the server decides which lesson is open,
// so the prompt never names a lesson number.
export function starterPrompt(
  category: ChatCategory | "developer",
  course?: string,
): string {
  const what = course
    ? `"${course}" on Course of AI`
    : "my course on Course of AI";
  if (category === "developer")
    return `I am learning ${what}. Teach me my current lesson, one stage at a time. Ask me before you explain, and let me write the fix myself.`;
  return category === "professional"
    ? `I am learning ${what}. Help me practise my current lesson. Go one step at a time, give me a ready prompt to copy and a made-up work example to try it on. Then wait for my work and tell me one thing that is good and one thing to fix.`
    : `I am learning ${what}. Teach me my current lesson. Go one step at a time: the idea first, then the maths worked out with small numbers, then ask me questions. Offer a Google Colab example only at the end.`;
}
