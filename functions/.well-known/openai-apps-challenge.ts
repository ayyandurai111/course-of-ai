// /.well-known/openai-apps-challenge: proves to OpenAI that this domain is ours. Set the token from the ChatGPT
// submission dashboard with:  npx wrangler pages secret put OPENAI_APPS_CHALLENGE   then deploy again.
import type { Env } from "../../server/env.ts";

export const onRequest: PagesFunction<Env> = ({ env }) =>
  env.OPENAI_APPS_CHALLENGE
    ? new Response(env.OPENAI_APPS_CHALLENGE.trim(), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    : new Response("Not found.", { status: 404 });
