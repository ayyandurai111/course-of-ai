import { describe, expect, it } from "vitest";
import { ago } from "./ago";

const now = Date.parse("2026-10-29T12:00:00Z");
const daysBack = (n: number) => new Date(now - n * 86_400_000).toISOString();

describe("ago (freshness label on the landing page)", () => {
  it("says today, yesterday, days and months", () => {
    expect(ago(daysBack(0), now)).toBe("today");
    expect(ago(daysBack(1), now)).toBe("yesterday");
    expect(ago(daysBack(3), now)).toBe("3 days ago");
    expect(ago(daysBack(45), now)).toBe("1 month ago");
    expect(ago(daysBack(100), now)).toBe("3 months ago");
    expect(ago(daysBack(400), now)).toBe("over a year ago");
  });
  it("returns nothing for a missing or broken date", () => {
    expect(ago(null, now)).toBeNull();
    expect(ago("nope", now)).toBeNull();
  });
});
