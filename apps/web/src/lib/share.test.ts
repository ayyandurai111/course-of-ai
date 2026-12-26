import { describe, expect, it } from "vitest";
import { courseShareUrl, shareLinks } from "./share";

describe("courseShareUrl", () => {
  it("is the public course page", () => {
    expect(courseShareUrl("https://site.test", "ai-harness-engineering")).toBe(
      "https://site.test/courses/ai-harness-engineering",
    );
    expect(courseShareUrl("https://site.test/", "rag")).toBe(
      "https://site.test/courses/rag",
    );
  });
  it("refuses anything that is not a course slug", () => {
    for (const bad of [
      "",
      "../admin",
      "a b",
      "A",
      "x/y",
      "x?y=1",
      "javascript:alert(1)",
      "-x",
    ])
      expect(courseShareUrl("https://site.test", bad)).toBeNull();
  });
});

describe("shareLinks", () => {
  const url = "https://site.test/courses/rag";
  it("has the usual apps, all https except email", () => {
    const links = shareLinks(url, "RAG Systems");
    expect(links.map((l) => l.name)).toEqual([
      "WhatsApp",
      "Telegram",
      "X",
      "LinkedIn",
      "Facebook",
      "Email",
    ]);
    for (const l of links)
      expect(l.href).toMatch(l.name === "Email" ? /^mailto:/ : /^https:\/\//);
  });
  it("encodes a nasty title so it cannot break out of the link", () => {
    const links = shareLinks(url, 'A&b=1#x "q"\n<script>');
    for (const l of links) {
      expect(l.href).not.toMatch(/[\s"<>]/);
      expect(l.href).not.toContain("#x");
    }
    expect(links[1].href).toContain("url=" + encodeURIComponent(url));
  });
});
