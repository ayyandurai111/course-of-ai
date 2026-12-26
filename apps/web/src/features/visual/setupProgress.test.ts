import { describe, expect, it } from "vitest";
import { readSetup } from "./setupProgress";

const tools = ["chatgpt", "claude"];

describe("readSetup", () => {
  it("starts at the first tool when nothing usable is saved", () => {
    for (const raw of [null, "oops", '{"tool":"cursor","done":2}'])
      expect(readSetup(raw, tools)).toEqual({ tool: "chatgpt", done: 0 });
  });
  it("keeps a saved tool and limits the step", () => {
    expect(readSetup('{"tool":"claude","done":9}', tools)).toEqual({
      tool: "claude",
      done: 2,
    });
  });
});
