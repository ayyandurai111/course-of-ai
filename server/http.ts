// Small HTTP helpers shared by every function: safe response headers, who is calling, and a body reader
// that stops at a size limit.

// `_headers` (apps/web/public/_headers) only covers the website's files. Cloudflare does NOT apply it to
// Pages Functions, so every API answer carries its own copy of the headers that matter.
export const API_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  // JSON answers must never appear as search results (Google may still read /api/courses to draw the page).
  "X-Robots-Tag": "noindex",
} as const;

// A JSON answer with the safe headers. `extra` can override (for example a public Cache-Control).
export const jsonResponse = (
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...API_HEADERS, ...extra },
  });

// The caller's address as Cloudflare saw it. Cloudflare overwrites this header on every request, so a caller
// cannot choose it. Empty on a local test or `wrangler dev` run without the header: limits that need it skip then.
export const clientIp = (req: Request): string => {
  const ip = (req.headers.get("cf-connecting-ip") ?? "").trim();
  return ip.length > 0 && ip.length <= 64 ? ip : "";
};

// Reads the request body as text, but gives up (returns null) as soon as it grows past `max` bytes.
// Content-Length can be missing (chunked uploads) or wrong, so the bytes are counted as they arrive.
export async function readBodyLimited(
  req: Request,
  max: number,
): Promise<string | null> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > max) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}
