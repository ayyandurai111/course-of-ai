import { describe, expect, it } from "vitest";
import { isChatCategory, starterPrompt } from "./learnWith";

describe("learnWith", () => {
  it("treats only developer as a coding category", () => {
    expect(isChatCategory("developer")).toBe(false);
    expect(isChatCategory("professional")).toBe(true);
    expect(isChatCategory("ml-dl-engineer")).toBe(true);
  });

  it("names the course, and never developer tools, in the prompt", () => {
    const p = starterPrompt("professional", "AI for HR Professionals");
    expect(p).toContain('"AI for HR Professionals"');
    expect(p).not.toMatch(/\b(MCP|server|code|terminal)\b/i);
    expect(starterPrompt("ml-dl-engineer")).toContain("my course");
  });
});
