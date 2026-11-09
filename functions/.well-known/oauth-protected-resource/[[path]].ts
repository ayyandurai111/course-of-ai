// /.well-known/oauth-protected-resource and /.well-known/oauth-protected-resource/mcp:
// tells an AI app which sign-in server protects /mcp (RFC 9728). That server is our own, at /api/auth.
import { protectedResourceMetadata } from "../../../server/mcp.ts";
import type { Env } from "../../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request }) =>
  request.method === "GET" || request.method === "HEAD"
    ? protectedResourceMetadata(request)
    : new Response("Use GET.", { status: 405 });
