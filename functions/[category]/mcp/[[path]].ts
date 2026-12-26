// /<category>/mcp and everything under it (for example /developer/mcp): the MCP server of one course category.
// An unknown category answers 404 inside handleMcp. (The old address /mcp is functions/mcp/[[path]].ts.)
import { handleMcp } from "../../../server/mcp.ts";
import type { Env } from "../../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleMcp(request, env);
