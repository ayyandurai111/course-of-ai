// Rewrites the grey "boot" skeletons in apps/web/index.html (shown before any JavaScript runs) from the REAL
// React skeleton components, so the first paint and the React skeleton are always the same picture.
//   node scripts/gen-boot-skeletons.mjs          rewrite index.html
//   node scripts/gen-boot-skeletons.mjs --check  fail if index.html is out of date (for CI)
import * as esbuild from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const web = join(root, "apps", "web");
const tmp = join(root, "build", "boot-gen");
mkdirSync(tmp, { recursive: true });

const entry = join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { renderToStaticMarkup } from "react-dom/server";
import SiteHeader from ${JSON.stringify(join(web, "src/components/SiteHeader.tsx"))};
import { LegalLinks } from ${JSON.stringify(join(web, "src/features/legal/Legal.tsx"))};
import { StorySkeleton, LoginSkeleton, DashboardSkeleton } from ${JSON.stringify(join(web, "src/components/Skeleton.tsx"))};
const header = () => renderToStaticMarkup(<SiteHeader session={null} onSignOut={() => {}} />);
export function landing() {
  return header() + renderToStaticMarkup(<main className="story-main" aria-busy="true"><div className="story"><StorySkeleton /></div></main>);
}
const brand = () => header().match(/<a class="brand"[\\s\\S]*?<\\/a>/)[0];
export function dashboard(section) {
  return '<header class="topbar">' + brand() + '</header>' + renderToStaticMarkup(<DashboardSkeleton section={section} />);
}
export function login() {
  // App.tsx puts the legal-links footer under every page except the dashboard, admin and landing story.
  return header() + renderToStaticMarkup(<><LoginSkeleton /><LegalLinks /></>);
}
`,
);
const out = join(tmp, "entry.mjs");
await esbuild.build({
  entryPoints: [entry],
  outfile: out,
  bundle: true,
  format: "esm",
  platform: "node",
  jsx: "automatic",
  logLevel: "error",
  nodePaths: [join(root, "node_modules")],
  external: ["react", "react-dom"],
});
// SiteHeader reads window.location while rendering; give it the page each skeleton stands in for.
const render = async (fn, pathname) => {
  globalThis.window = { location: { pathname, hash: "" } };
  const mod = await import(pathToFileURL(out).href + `?${fn}`);
  return mod[fn]();
};
const landing = await render("landing", "/");
const login = await render("login", "/login");

const { dashboard } = await import(pathToFileURL(out).href + "?dashboard");
const sections = ["home", "study", "connect", "account"];
const boards = sections.map((s) => {
  globalThis.window = { location: { pathname: "/dashboard", hash: "" } };
  return [s === "home" ? "boot-dashboard" : `boot-${s}`, dashboard(s)];
});

const file = join(web, "index.html");
let html = readFileSync(file, "utf8");
const put = (id, body) => {
  const re = new RegExp(
    `(<div id="${id}">)[\\s\\S]*?(</div>\\s*<!--/${id}-->)`,
  );
  const block = `<div id="${id}">${body}</div><!--/${id}-->`;
  if (re.test(html)) html = html.replace(re, () => block);
  else throw new Error(`index.html has no #${id} block with a closing marker`);
};
put("boot-landing", landing);
put("boot-login", login);
for (const [id, body] of boards) put(id, body);
if (process.argv.includes("--check")) {
  if (html !== readFileSync(file, "utf8")) {
    console.error(
      "apps/web/index.html boot skeletons are out of date. Run: node scripts/gen-boot-skeletons.mjs",
    );
    process.exit(1);
  }
  console.log("boot skeletons are up to date");
} else {
  writeFileSync(file, html);
  console.log("index.html boot skeletons rewritten");
}
