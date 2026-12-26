// The old address /mcp and everything under it. It still works and means the default category (developer);
// the real addresses are /<category>/mcp (functions/[category]/mcp/[[path]].ts).
import { handleMcp } from "../../server/mcp.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleMcp(request, env);
