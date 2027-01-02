// Change these two lines to rename the site.
export const SITE_NAME = "Course of AI";
// The name the learner's AI app shows for each MCP server. One per category, so they never clash.
const MCP_NAMES: Record<string, string> = {
  developer: "courseofai-ai-engineer",
  professional: "courseofai-office-work",
  "ml-dl-engineer": "courseofai-ml-dl",
};
/** Takes the MCP address; the old /mcp address is the developer one. */
export const mcpName = (mcpUrl: string): string => {
  const category = /\/([a-z0-9-]+)\/mcp\/?$/.exec(mcpUrl)?.[1] ?? "developer";
  return MCP_NAMES[category] ?? `courseofai-${category}`;
};

// Legal pages (/privacy and /terms). Change these before you go live.
// The email is where learners write to ask about their data. Use one you really read.
export const CONTACT_EMAIL = "contact@course-of-ai.com";
// The date you last changed the legal text. Update it every time you edit a legal page.
export const LEGAL_UPDATED = "27 December 2026";

// Shown on the Contact page. Change these before you take money.
export const BUSINESS_NAME = "Course of AI";
export const BUSINESS_PLACE = "Salem, Tamil Nadu, India";
// How fast you usually answer support emails (shown on the Contact page).
export const SUPPORT_REPLY_TIME = "within 7 days";
