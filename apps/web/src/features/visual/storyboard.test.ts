import { describe, expect, it } from "vitest";
import { panelArt, roughFrame } from "./storyboardArt";
import type { Panel } from "./types";

const panel = (over: Partial<Panel> = {}): Panel => ({
  c: "blue",
  cap: "A caption.",
  mood: "flat",
  say: ["Hello"],
  screen: { h: "Heading", l: ["One", "Two", "Three"], bad: [1] },
  ...over,
});

describe("storyboard drawing", () => {
  it("draws all four panel layouts, and the same lesson always gets the same faces", () => {
    for (let step = 0; step < 4; step++) {
      const a = panelArt(
        panel({ think: ["Hmm"], tag: ["Careful"] }),
        step,
        "x-1",
      );
      expect(a).toContain("Heading");
      expect(a).toBe(
        panelArt(panel({ think: ["Hmm"], tag: ["Careful"] }), step, "x-1"),
      );
    }
  });

  it("escapes every piece of text, so lesson text can never add markup", () => {
    const evil = '<img src=x onerror="alert(1)">';
    const art = panelArt(
      panel({
        say: [evil],
        think: [evil],
        tag: [evil],
        screen: { h: evil, l: [evil, evil, evil] },
      }),
      3,
      "x",
    );
    expect(art).not.toContain("<img");
    expect(art).toContain("&lt;img");
  });

  it("never gives a person a missing colour (no 'undefined' in the picture)", () => {
    for (const seed of [
      "a",
      "b",
      "ai-for-finance-professionals-8",
      "z".repeat(40),
    ])
      for (let step = 0; step < 4; step++)
        expect(panelArt(panel(), step, seed)).not.toContain("undefined");
  });

  it("draws the same hand-drawn frame for the same id", () => {
    expect(roughFrame("k")).toBe(roughFrame("k"));
    expect(roughFrame("k")).not.toBe(roughFrame("m"));
  });
});
