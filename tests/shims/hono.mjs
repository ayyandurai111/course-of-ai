// Stand-in for Hono: exact paths, "/prefix/*" patterns and ":name" segments (one path piece), first match wins.
// "/:category/mcp/*" matches "/developer/mcp" and "/developer/mcp/x"; a trailing "/*" matches the rest.
function matchParams(pattern, path) {
  const want = pattern.split("/");
  const got = path.split("/");
  const rest = want[want.length - 1] === "*";
  if (rest ? got.length < want.length - 1 : got.length !== want.length)
    return false;
  return want.every((w, i) =>
    w === "*" ? true : w.startsWith(":") ? Boolean(got[i]) : w === got[i],
  );
}
export class Hono {
  constructor() {
    this.routes = [];
  }
  all(path, handler) {
    this.routes.push({ path, handler });
    return this;
  }
  get(path, handler) {
    return this.all(path, handler);
  }
  get fetch() {
    return async (req) => {
      const p = new URL(req.url).pathname;
      for (const r of this.routes) {
        const ok = r.path.includes("/:")
          ? matchParams(r.path, p)
          : r.path.endsWith("/*")
            ? p === r.path.slice(0, -2) || p.startsWith(r.path.slice(0, -1))
            : p === r.path;
        if (ok) return await r.handler({ req: { raw: req } });
      }
      return new Response("Not Found", { status: 404 });
    };
  }
}
