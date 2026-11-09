// Everything the D1 tests need from the real server code, in one bundle (so they share one environment).
export { db, TABLES } from "../../server/db.ts";
export { setEnv } from "../../server/env.ts";
export { handleAccount } from "../../server/account.ts";
export { handleCourses } from "../../server/courses.ts";
export { handleMcp } from "../../server/mcp.ts";
