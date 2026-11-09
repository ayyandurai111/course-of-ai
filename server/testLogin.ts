// "Open test account": one click on the login page signs in as a shared test learner who owns EVERY course.
// It is for local work and staging, so it is OFF unless the server is told otherwise:
//   TEST_LOGIN_ENABLED=true   (in .dev.vars, or a Cloudflare Pages PREVIEW variable; never in wrangler.toml)
// When it is off the two addresses below do not exist at all (404), so the login page shows no button and
// nobody can call them. Never switch it on for the live site: it hands every paid course out for free.
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import type { Env } from "./env.ts";

export const TEST_LOGIN_PATH = "/test-login";
export const TEST_ACCOUNT_EMAIL = "test-learner@course-of-ai.test";

export const testLoginEnabled = (env: Pick<Env, "TEST_LOGIN_ENABLED">) =>
  env.TEST_LOGIN_ENABLED === "true";

/** Better Auth plugin: GET /api/auth/test-login says "on"; POST /api/auth/test-login signs the test learner in. */
export function testLoginPlugin(env: Env) {
  return {
    id: "test-login",
    endpoints: {
      testLoginStatus: createAuthEndpoint(
        TEST_LOGIN_PATH,
        { method: "GET" },
        async (ctx) => ctx.json({ enabled: true }),
      ),
      testLogin: createAuthEndpoint(
        TEST_LOGIN_PATH,
        { method: "POST" },
        async (ctx) => {
          // Only this site's own page may ask (a page on another site must not sign a visitor in behind their back).
          const from = ctx.headers?.get("origin");
          if (from && from !== new URL(ctx.context.baseURL).origin)
            throw new APIError("FORBIDDEN", {
              message: "Not allowed from another site.",
            });
          const adapter = ctx.context.internalAdapter;
          const found = await adapter.findUserByEmail(TEST_ACCOUNT_EMAIL);
          const user =
            found?.user ??
            (await adapter.createUser(
              {
                email: TEST_ACCOUNT_EMAIL,
                name: "Test learner",
                emailVerified: true,
              },
              { method: "test-login" },
            ));
          // Every course, published or not, and every course added since the last click. A revoked or expired
          // row is switched back on, so the account always opens everything.
          await env.DB.prepare(
            "INSERT INTO enrollments (user_id, course_id, status, source, expires_at) " +
              "SELECT ?, id, 'active', 'manual', NULL FROM courses WHERE true " +
              "ON CONFLICT (user_id, course_id) DO UPDATE SET status = 'active', expires_at = NULL",
          )
            .bind(user.id)
            .run();
          const session = await adapter.createSession(user.id);
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ ok: true });
        },
      ),
    },
  } as const;
}
