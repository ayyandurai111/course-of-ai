import { describe, expect, it } from "vitest";
import { safeRedirect } from "./safeUrl";

describe("safeRedirect (where an AI app's sign-in sends the browser)", () => {
  it("follows normal https addresses", () => {
    expect(
      safeRedirect("https://claude.ai/api/mcp/auth_callback?code=abc"),
    ).toBe("https://claude.ai/api/mcp/auth_callback?code=abc");
  });
  it("follows http only on this computer (Claude Code, Cursor)", () => {
    expect(safeRedirect("http://localhost:54321/callback?code=1")).toContain(
      "localhost:54321",
    );
    expect(safeRedirect("http://127.0.0.1:8080/cb")).toContain("127.0.0.1");
    expect(safeRedirect("http://evil.example/cb")).toBeNull();
    expect(safeRedirect("http://localhost.evil.example/cb")).toBeNull();
  });
  it("allows desktop app schemes but never ones that run code", () => {
    expect(
      safeRedirect("cursor://anysphere.cursor-retrieval/oauth/callback?code=1"),
    ).not.toBeNull();
    for (const bad of [
      "javascript:alert(document.cookie)",
      "JaVaScRiPt:alert(1)",
      " javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "blob:https://x/1",
      'ms-msdt:/id PCWDiagnostic /skip force /param "IT_BrowseForFile=x"',
      "search-ms:query=x&crumb=location:\\\\evil\\share",
      "ms-officecmd:{}",
      "intent://x#Intent;scheme=http;end",
      "ssh://evil.example/x",
      "ws://localhost/x",
      "mailto:a@b.c",
      "x-apple-data-detectors://0",
    ]) {
      expect(safeRedirect(bad), bad).toBeNull();
    }
  });
  it("rejects an address that hides its real host behind a user name", () => {
    expect(safeRedirect("https://claude.ai@evil.example/cb")).toBeNull();
    expect(safeRedirect("https://user:pass@claude.ai/cb")).toBeNull();
    expect(safeRedirect("http://localhost@evil.example/cb")).toBeNull();
  });
  it("rejects things that are not addresses", () => {
    for (const bad of [
      undefined,
      null,
      42,
      {},
      "",
      "not a url",
      "/relative/path",
      "x".repeat(5000),
    ]) {
      expect(safeRedirect(bad)).toBeNull();
    }
  });
});
