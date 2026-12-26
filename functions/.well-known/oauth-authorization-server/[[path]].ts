// /.well-known/oauth-authorization-server/api/auth: tells an AI app where our OAuth server's addresses are (RFC 8414).
import { handleWellKnown } from "../../../server/betterAuth.ts";
import type { Env } from "../../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ request, env, waitUntil }) =>
  request.method === "GET" || request.method === "HEAD"
    ? handleWellKnown(request, env, "oauth-authorization-server", {
        waitUntil: (p) => waitUntil(p),
      })
    : new Response("Use GET.", { status: 405 });
