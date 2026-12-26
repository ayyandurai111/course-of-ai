// Swaps server/betterAuth.ts and server/session.ts for tests/shims/better-auth-fake.mjs, in the two ways the tests load server code:
//   fakeAuthPlugin     for esbuild bundles
//   register()         for tests that import server/*.ts directly (node --import ./tests/helpers/fake-auth.mjs)
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
export const FAKE = join(here, "..", "shims", "better-auth-fake.mjs");

export const fakeAuthPlugin = {
  name: "fake-auth",
  setup(build) {
    build.onResolve({ filter: /(^|\/)(betterAuth|session)\.ts$/ }, () => ({
      path: FAKE,
    }));
  },
};

export function installLoader() {
  const code = `export async function resolve(s, c, next) {
    if (/(^|\\/)(betterAuth|session)\\.ts$/.test(s)) return { url: ${JSON.stringify(pathToFileURL(FAKE).href)}, shortCircuit: true };
    return next(s, c);
  }`;
  register("data:text/javascript," + encodeURIComponent(code));
}
if (!process.env.FAKE_AUTH_NO_REGISTER) installLoader();
