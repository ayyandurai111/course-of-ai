// /mcp and everything under it: the MCP server that AI apps connect to.
import { handleMcp } from "../../server/mcp.ts";
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env }) => handleMcp(request, env);
