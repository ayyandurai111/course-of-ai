// Checks an address before the browser is sent there. The addresses come from our own servers or from
// our sign-in server, but a navigation to "javascript:" or "data:" would run code, so those are never followed.

// Schemes that run code, read local files, or hand the address to a system tool instead of an app.
// (Windows "ms-*" handlers such as ms-msdt: have been used to run commands from a link.)
const BLOCKED = new Set([
  "javascript:",
  "data:",
  "vbscript:",
  "file:",
  "blob:",
  "about:",
  "filesystem:",
  "view-source:",
  "ftp:",
  "sftp:",
  "ssh:",
  "telnet:",
  "smb:",
  "ws:",
  "wss:",
  "intent:",
  "jar:",
  "chrome:",
  "resource:",
  "search-ms:",
  "search:",
  "mailto:",
  "tel:",
  "sms:",
]);
const BLOCKED_PREFIX = ["ms-", "x-"];

// OAuth: the AI app's own address. https is normal. http only for the same computer (localhost, how
// Claude Code and Cursor receive the answer). Other app schemes (for example cursor://) are allowed
// because desktop apps use them, but never the dangerous ones above.
export function safeRedirect(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 4096) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (
    BLOCKED.has(url.protocol) ||
    BLOCKED_PREFIX.some((p) => url.protocol.startsWith(p))
  )
    return null;
  // "https://trusted.com@evil.com" is a classic way to make a bad address look good.
  if (url.username || url.password) return null;
  if (url.protocol === "http:") {
    const local =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "[::1]";
    return local ? url.href : null;
  }
  return url.href;
}
