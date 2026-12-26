// Fails (exit 1) if the built website could leak a secret.
// Run after `npm run build` (npm run build:check does both). Looks in apps/web/dist for:
//   1. the names of our sign-in secrets (BETTER_AUTH_SECRET, GOOGLE_CLIENT_SECRET): the website must never know them
//   2. a Google OAuth client secret: GOCSPX- followed by a long random string
//   3. a Cloudflare API token or the names of server-only settings (CLOUDFLARE_API_TOKEN, ADMIN_EMAILS)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { loadEnv, repoRoot } from "./lib/env.mjs";

loadEnv();

const distDir = join(repoRoot, "apps", "web", "dist");
if (!existsSync(distDir)) {
  console.error("apps/web/dist does not exist. Run `npm run build` first.");
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const rules = [
  {
    name: "the text BETTER_AUTH_SECRET",
    test: (text) => text.includes("BETTER_AUTH_SECRET"),
  },
  {
    name: "the text GOOGLE_CLIENT_SECRET",
    test: (text) => text.includes("GOOGLE_CLIENT_SECRET"),
  },
  {
    name: "a Google OAuth client secret (GOCSPX-...)",
    test: (text) => /GOCSPX-[A-Za-z0-9_-]{20,}/.test(text),
  },
  {
    name: "the text CLOUDFLARE_API_TOKEN",
    test: (text) => text.includes("CLOUDFLARE_API_TOKEN"),
  },
  {
    name: "the text ADMIN_EMAILS",
    test: (text) => text.includes("ADMIN_EMAILS"),
  },
  // Paid courses: the Razorpay Key ID is public, but the secrets must never reach the website.
  {
    name: "the text RAZORPAY_KEY_SECRET",
    test: (text) => text.includes("RAZORPAY_KEY_SECRET"),
  },
  {
    name: "the text RAZORPAY_WEBHOOK_SECRET",
    test: (text) => text.includes("RAZORPAY_WEBHOOK_SECRET"),
  },
  {
    name: "a live Razorpay key secret",
    test: (text) =>
      /rzp_live_[A-Za-z0-9]{10,}/.test(text) && /key_secret/i.test(text),
  },
];
// The real admin addresses must not be in the bundle either.
for (const email of (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim())
  .filter((e) => e.length >= 6))
  rules.push({
    name: "an address from ADMIN_EMAILS",
    test: (text) => text.includes(email),
  });

const files = walk(distDir);
const problems = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const rule of rules) {
    if (rule.test(text))
      problems.push(`${relative(repoRoot, file)} contains ${rule.name}`);
  }
}

if (problems.length > 0) {
  console.error("SECRET CHECK FAILED:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(
  `Secret check passed: ${files.length} built files scanned, no server secrets found.`,
);
