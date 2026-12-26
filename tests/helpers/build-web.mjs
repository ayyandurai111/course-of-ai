// Bundles the REAL website code (apps/web/src) for the browser test, swapping only the sign-in client.
import * as esbuild from "esbuild";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..");

export async function buildWeb(origin, { name = "web" } = {}) {
  const out = join(repoRoot, "build", "test", name);
  mkdirSync(out, { recursive: true });
  await esbuild.build({
    entryPoints: [join(repoRoot, "apps", "web", "src", "main.tsx")],
    bundle: true,
    outdir: out,
    entryNames: "app",
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    loader: { ".woff": "dataurl", ".woff2": "dataurl" },
    logLevel: "error",
    // Root-absolute urls in CSS (url("/story/x.png")) point into apps/web/public, which Vite serves as is.
    external: readdirSync(join(repoRoot, "apps", "web", "public"), {
      withFileTypes: true,
    })
      .filter((d) => d.isDirectory())
      .map((d) => `/${d.name}/*`),
    define: {
      "import.meta.env.DEV": "true",
      "import.meta.env.PROD": "false",
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
    plugins: [
      {
        name: "fake-sign-in",
        setup(b) {
          b.onResolve(
            {
              filter:
                /^(better-auth\/react|@better-auth\/oauth-provider\/client)$/,
            },
            () => ({
              path: join(here, "..", "shims", "better-auth-browser.mjs"),
            }),
          );
        },
      },
    ],
  });
  writeFileSync(
    join(out, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>t</title><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>`,
  );
  return out;
}
