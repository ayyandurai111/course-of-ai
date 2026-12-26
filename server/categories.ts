// Course categories and their MCP addresses. Every category has its own MCP server:
//   https://<site>/<category>/mcp      for example  https://<site>/developer/mcp
// and that server shows an AI app ONLY the courses of that category.
//
// The list is courses/categories.json (the same file `npm run courses:push` writes to the database), bundled into the
// server at build time. A new category therefore needs: an entry in that file, `npm run courses:push`, and `npm run deploy`.
import list from "../courses/categories.json" with { type: "json" };

export const CATEGORY_IDS: string[] = list.map((c) => c.id);
/** Courses without a category, and the old address /mcp, belong to this one. */
export const DEFAULT_CATEGORY = "developer";
/** The address AI apps used before categories existed. It still works and means the default category. */
export const LEGACY_MCP_PATH = "/mcp";

export const isCategory = (id: string): boolean => CATEGORY_IDS.includes(id);
export const mcpPath = (category: string): string => `/${category}/mcp`;

/** Every address an MCP server answers on (the OAuth server must know all of them). */
export const ALL_MCP_PATHS: string[] = [
  ...CATEGORY_IDS.map(mcpPath),
  LEGACY_MCP_PATH,
];

export type McpRoute = {
  category: string;
  /** The address that tokens are issued for: `/developer/mcp`, or `/mcp` for the old address. */
  resourcePath: string;
};

/** Which MCP server does this request path belong to? null = none (unknown category, or not an MCP path). */
export function mcpRoute(pathname: string): McpRoute | null {
  if (
    pathname === LEGACY_MCP_PATH ||
    pathname.startsWith(`${LEGACY_MCP_PATH}/`)
  )
    return { category: DEFAULT_CATEGORY, resourcePath: LEGACY_MCP_PATH };
  const m = /^\/([a-z0-9][a-z0-9-]{0,63})\/mcp(?:\/|$)/.exec(pathname);
  if (!m || !isCategory(m[1])) return null;
  return { category: m[1], resourcePath: mcpPath(m[1]) };
}
