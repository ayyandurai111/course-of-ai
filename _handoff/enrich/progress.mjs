// node _handoff/enrich/progress.mjs : which lessons already have per-step "deep" (Go deeper) content
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "courses");
let done = 0, total = 0;
for (const c of readdirSync(root)) for (const l of readdirSync(join(root, c)).filter((x) => x.startsWith("lesson-"))) {
  const f = join(root, c, l, "visual.json"); if (!existsSync(f)) continue;
  const v = JSON.parse(readFileSync(f, "utf8")); total++;
  const n = v.S.filter((s) => s.deep?.length).length, ok = n === v.S.length; if (ok) done++;
  console.log(`${ok ? "DONE " : n ? "PART " : "TODO "} ${c}/${l}  ${n}/${v.S.length} steps`);
}
console.log(`\n${done} of ${total} lessons have deep content on every step`);
