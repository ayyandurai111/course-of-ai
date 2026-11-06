// Everything the attack tests need from the real server code, in one bundle.
export { setEnv } from "../../server/env.ts";
export { handleAccount } from "../../server/account.ts";
export { handleCourses } from "../../server/courses.ts";
export { handleMcp } from "../../server/mcp.ts";
export { handleRazorpayWebhook } from "../../server/webhook.ts";
