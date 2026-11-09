// Stand-in for Hono: exact paths and "/prefix/*" patterns, first match wins.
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
        const ok = r.path.endsWith("/*")
          ? p === r.path.slice(0, -2) || p.startsWith(r.path.slice(0, -1))
          : p === r.path;
        if (ok) return await r.handler({ req: { raw: req } });
      }
      return new Response("Not Found", { status: 404 });
    };
  }
}
