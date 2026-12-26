import { describe, expect, it } from "vitest";
import { timeLeft } from "./access";

describe("timeLeft", () => {
  it("words the time left", () => {
    expect(timeLeft(0)).toBe("ends today");
    expect(timeLeft(1)).toBe("1 day left");
    expect(timeLeft(20)).toBe("20 days left");
    expect(timeLeft(90)).toBe("3 months left");
  });
});
