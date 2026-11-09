import { describe, expect, it } from "vitest";
import { accessLine, durationLabel, expiredLine, timeLeft } from "./access";

describe("timeLeft", () => {
  it("words the time left", () => {
    expect(timeLeft(0)).toBe("ends today");
    expect(timeLeft(1)).toBe("1 day left");
    expect(timeLeft(12)).toBe("12 days left");
    expect(timeLeft(59)).toBe("59 days left");
    expect(timeLeft(60)).toBe("2 months left");
    expect(timeLeft(330)).toBe("11 months left");
  });
});

describe("accessLine", () => {
  it("names the period, the end date and the time left", () => {
    const l = accessLine({
      durationMonths: 12,
      expiresAt: "2027-03-12T10:00:00.000Z",
      daysLeft: 200,
    });
    expect(l?.text).toBe("1-year access · valid until 12 Mar 2027 · 6 months left");
    expect(l?.tone).toBe("ok");
    expect(
      accessLine({
        durationMonths: 6,
        expiresAt: "2027-03-12T10:00:00.000Z",
        daysLeft: 200,
      })?.text,
    ).toMatch(/^6-month access/);
  });
  it("warns in the last 30 days", () => {
    expect(
      accessLine({
        durationMonths: 6,
        expiresAt: "2027-03-12T10:00:00.000Z",
        daysLeft: 30,
      })?.tone,
    ).toBe("soon");
    expect(
      accessLine({
        durationMonths: 6,
        expiresAt: "2027-03-12T10:00:00.000Z",
        daysLeft: 31,
      })?.tone,
    ).toBe("ok");
  });
  it("says nothing when there is no end date", () => {
    expect(accessLine({ durationMonths: 12, expiresAt: null, daysLeft: null })).toBeNull();
  });
});

describe("labels", () => {
  it("only the two real durations have a label", () => {
    expect(durationLabel(6)).toBe("6-month");
    expect(durationLabel(12)).toBe("1-year");
    expect(durationLabel(3)).toBe("");
  });
  it("words an ended course", () => {
    expect(expiredLine("2027-03-12T10:00:00.000Z")).toBe("Your access ended on 12 Mar 2027.");
  });
});
