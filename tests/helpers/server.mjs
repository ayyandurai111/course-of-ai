// Test server: runs the REAL server code (bundled from server/) against the in-memory database,
// plus a tiny stand-in for the sign-in server (GET /test-auth/user). The D1 query layer itself is tested
// against real SQLite in tests/backend/d1.test.mjs.
import * as esbuild from "esbuild";
import http from "node:http";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { db, env } from "./state.mjs";
import { fakeAuthPlugin } from "./fake-auth.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..");

export { db, env };

const SHIMS = { hono: "hono.mjs", "mcp-lite": "mcp-lite.mjs", zod: "zod.mjs" };
const shimPlugin = {
  name: "shim",
  setup(build) {
    // The query layer is swapped for the in-memory database.
    fakeAuthPlugin.setup(build);
    build.onResolve({ filter: /(^|\/)db\.ts$/ }, () => ({ path: join(here, "..", "shims", "db.mjs") }));
    build.onResolve({ filter: /^(hono|mcp-lite|zod)$/ }, (args) => ({
      path: join(here, "..", "shims", SHIMS[args.path]),
    }));
  },
};

// Bundles server/<file>.ts and returns its exported handler.
async function loadHandler(file, exportName) {
  const outfile = join(repoRoot, "build", "test", "functions", `${file}.mjs`);
  mkdirSync(dirname(outfile), { recursive: true });
  await esbuild.build({
    entryPoints: [join(repoRoot, "server", `${file}.ts`)],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile,
    plugins: [shimPlugin],
    logLevel: "error",
  });
  const mod = await import(pathToFileURL(outfile).href + "?v=" + Date.now());
  return (req) => mod[exportName](req, env);
}

const toRequest = async (req, url) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers))
    if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(",") : v);
  return new Request(url, {
    method: req.method,
    headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
  });
};
const send = async (res, response) => {
  const headers = Object.fromEntries(response.headers);
  const cookies = response.headers.getSetCookie();
  if (cookies.length) headers["set-cookie"] = cookies; // several cookies must stay several headers
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
};
const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", ...extra },
  });

// Stand-in for the real /api/auth/test-login (server/testLogin.ts, tested on real SQLite in better-auth.test.mjs).
// Off unless a test sets S.testLogin.on = true, like the real one is off unless TEST_LOGIN_ENABLED=true.
const testLogin = { on: false, clicks: 0 };

export async function startServer({ port = 0, webDir = null } = {}) {
  const account = await loadHandler("account", "handleAccount");
  const courses = await loadHandler("courses", "handleCourses");
  const mcp = await loadHandler("mcp", "handleMcp");

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const path = url.pathname;

      // ---- the real server code (what Cloudflare Pages Functions run) ----
      if (path === "/api/account") return send(res, await account(await toRequest(req, url.href)));
      if (path === "/api/courses") return send(res, await courses(await toRequest(req, url.href)));
      if (path === "/mcp" || path.startsWith("/mcp/"))
        return send(res, await mcp(await toRequest(req, url.href)));
      if (path.startsWith("/.well-known/oauth-protected-resource"))
        return send(
          res,
          await mcp(await toRequest(req, new URL("/mcp/.well-known/oauth-protected-resource", url).href)),
        );

      // ---- stand-in for the sign-in server: "who owns this token?" ----
      if (path === "/test-auth/user") {
        const token = (req.headers.authorization ?? "").replace(/^bearer /i, "");
        const user = db.users.get(db.tokens.get(token));
        if (!user) return send(res, json(401, { msg: "invalid JWT" }));
        return send(
          res,
          json(200, {
            id: user.id,
            email: user.email,
            created_at: user.created_at ?? "2026-01-01T00:00:00Z",
            last_sign_in_at: user.last_sign_in_at ?? null,
            // Set once the person has proved they own the address.
            email_confirmed_at: user.unconfirmed ? null : "2026-01-01T00:00:00Z",
            // How the person signed in. A test can set user.provider = "email".
            app_metadata: { provider: user.provider ?? "google", providers: [user.provider ?? "google"] },
          }),
        );
      }

      if (path === "/api/auth/test-login") {
        if (!testLogin.on) return send(res, json(404, { message: "not found" }));
        if (req.method === "GET") return send(res, json(200, { enabled: true }));
        if (req.method !== "POST") return send(res, json(405, { message: "no" }));
        const email = "test-learner@course-of-ai.test";
        let user = [...db.users.values()].find((u) => u.email === email);
        if (!user) {
          user = { id: randomUUID(), email, password: "x", created_at: new Date().toISOString() };
          db.users.set(user.id, user);
        }
        // Every course, switched back on if it was off (what the real one does with one SQL statement).
        const rows = db.tables.enrollments;
        for (const c of await db.from("courses").select("id").then((r) => r.data ?? [])) {
          const have = rows.find((e) => e.user_id === user.id && e.course_id === c.id);
          if (have) Object.assign(have, { status: "active", expires_at: null });
          else rows.push({ user_id: user.id, course_id: c.id, status: "active", source: "manual", payment_id: null, expires_at: null, created_at: new Date().toISOString() });
        }
        testLogin.clicks++;
        const token = "jwt_" + randomBytes(12).toString("hex");
        db.tokens.set(token, user.id);
        const who = encodeURIComponent(JSON.stringify({ id: user.id, email }));
        const ok = json(200, { ok: true });
        ok.headers.append("Set-Cookie", `fake_session=${token}; Path=/; SameSite=Lax`);
        ok.headers.append("Set-Cookie", `fake_user=${who}; Path=/; SameSite=Lax`);
        return send(res, ok);
      }

      if (path === "/auth/signup" || path === "/auth/login") {
        const { email, password } = JSON.parse((await (await toRequest(req, url.href)).text()) || "{}");
        const existing = [...db.users.values()].find((u) => u.email === email);
        if (path === "/auth/signup") {
          if (existing) return send(res, json(400, { message: "User already registered" }));
          if (!password || password.length < 8)
            return send(res, json(400, { message: "Password should be at least 8 characters" }));
          const user = { id: randomUUID(), email, password, created_at: new Date().toISOString() };
          db.users.set(user.id, user);
          const token = "jwt_" + randomBytes(12).toString("hex");
          db.tokens.set(token, user.id);
          return send(res, json(200, { token, user: { id: user.id, email } }));
        }
        if (!existing || existing.password !== password)
          return send(res, json(400, { message: "Invalid login credentials" }));
        const token = "jwt_" + randomBytes(12).toString("hex");
        existing.last_sign_in_at = new Date().toISOString();
        db.tokens.set(token, existing.id);
        return send(res, json(200, { token, user: { id: existing.id, email } }));
      }

      // ---- static files for the browser test ----
      if (webDir && req.method === "GET") {
        // Like the real host, serve the single-page site for /oauth/... too.
        // Same as the real host's "/* /index.html 200" rule: any address without a file extension is a page of the site.
        const file = /\.[a-z0-9]+$/i.test(path) ? path.slice(1) : "index.html";
        const full = join(webDir, file);
        if (existsSync(full) && full.startsWith(webDir)) {
          const type = file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".css")
              ? "text/css"
              : "text/html";
          return send(res, new Response(readFileSync(full), { headers: { "Content-Type": type } }));
        }
      }
      return send(res, json(404, { message: "not found" }));
    } catch (e) {
      console.error("test server error:", e);
      res.writeHead(500);
      res.end(String(e));
    }
  });

  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  const address = server.address();
  env.TEST_AUTH_URL = `http://127.0.0.1:${address.port}`;
  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((r) => server.close(r)),
    db,
    env,
    testLogin,
  };
}
