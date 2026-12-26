export async function resolve(spec, ctx, next) {
  const stubs = [
    "better-auth",
    "better-auth/plugins",
    "@better-auth/mcp",
    "jose",
    "kysely-d1",
  ];
  if (stubs.includes(spec)) return { url: "stub:" + spec, shortCircuit: true };
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  if (url.startsWith("stub:")) {
    const n = url.slice(5);
    const src = {
      "better-auth":
        "export const betterAuth = (o) => globalThis.__makeAuth(o);",
      "better-auth/plugins": "export const jwt = () => ({});",
      "@better-auth/mcp": "export const mcp = () => ({});",
      jose: "export const createLocalJWKSet=()=>0; export const jwtVerify=async()=>({payload:{}});",
      "kysely-d1": "export class D1Dialect { constructor(o){} }",
    }[n];
    return { format: "module", source: src, shortCircuit: true };
  }
  return next(url, ctx);
}
