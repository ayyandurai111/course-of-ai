// What the Cloudflare Pages Functions receive from Cloudflare (bindings, variables, secrets).
// Set in wrangler.toml (DB, GOOGLE_CLIENT_ID) and in the dashboard or with
// `npx wrangler pages secret put ADMIN_EMAILS` (the secret). See docs/SETUP.md.
export interface Env {
  /** The D1 database (free). Binding name must be DB. */
  DB: D1Database;
  /** A long random string that signs sessions and tokens. A SECRET: `wrangler pages secret put BETTER_AUTH_SECRET`. */
  BETTER_AUTH_SECRET: string;
  /** Google OAuth client id (Google Cloud Console > Credentials > OAuth client, type Web). */
  GOOGLE_CLIENT_ID: string;
  /** Google OAuth client secret. A SECRET: `wrangler pages secret put GOOGLE_CLIENT_SECRET`. */
  GOOGLE_CLIENT_SECRET: string;
  /** Comma-separated emails that may open /admin. */
  ADMIN_EMAILS?: string;
  /** Razorpay Key Id (starts rzp_test_ or rzp_live_). Public: the website needs it to open the payment box. */
  RAZORPAY_KEY_ID?: string;
  /** Razorpay Key Secret. A SECRET: only `wrangler pages secret put RAZORPAY_KEY_SECRET`, never in a file. */
  RAZORPAY_KEY_SECRET?: string;
  /** The webhook secret you type into Razorpay when you add the webhook. A SECRET too. */
  RAZORPAY_WEBHOOK_SECRET?: string;
  /** "true" adds an "Open test account" button to the login page (a learner who owns every course). Local and staging only. */
  TEST_LOGIN_ENABLED?: string;
  /** "off" switches ALL lesson locks off (server/gates.ts). For admin debugging only. Any other value, or nothing, means the locks are on. */
  GATES?: string;
  /** Seconds the learner must have had with step 1 before confirm_understood is accepted. Default 20. */
  GATE_MIN_EXPLAIN_SECONDS?: string;
  /** Seconds between the code being handed out and confirm_run being accepted. Default 30. */
  GATE_MIN_RUN_SECONDS?: string;
}

// Cloudflare hands the environment to every request. The rest of the code (which has no request
// object at hand) reads it from here. It is the same for every request of a deployment.
let current: Env | undefined;

export function setEnv(env: Env): void {
  current = env;
}

export function getEnv(): Env {
  if (!current) throw new Error("The environment was not set. Call setEnv(env) at the start of a request.");
  return current;
}
