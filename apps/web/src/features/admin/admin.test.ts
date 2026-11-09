import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "../../../../../server/csv";
import { dayBuckets, dayKey } from "../../../../../server/dates";
import { layoutBars, peakOf } from "./chartMath";
import { ago, longDate, shortDate, stoppedAt } from "./format";

// ---- CSV (the same code the admin_export_learners function uses) ----
describe("csvCell", () => {
  it("leaves plain text and numbers alone", () => {
    expect(csvCell("hello")).toBe("hello");
    expect(csvCell(42)).toBe("42");
    expect(csvCell(-5)).toBe("-5"); // a real number is not a formula
    expect(csvCell(0)).toBe("0");
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
  it("puts a ' in front of anything a spreadsheet would run as a formula", () => {
    for (const bad of [
      "=1+1",
      "+1",
      "-1",
      "@SUM(A1)",
      "\t=1",
      "\r=1",
      "\n=1",
    ]) {
      const out = csvCell(bad);
      expect(out.replace(/^"/, "")).toMatch(/^'/);
    }
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("-hello")).toBe("'-hello");
  });
  it("does not touch = + - @ in the middle of a text", () => {
    expect(csvCell("a=b")).toBe("a=b");
    expect(csvCell("name@example.com")).toBe("name@example.com");
    expect(csvCell("well-known")).toBe("well-known");
  });
  it("quotes cells with commas, quotes or line breaks, and doubles the quotes", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(csvCell('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`);
  });
});

describe("toCsv", () => {
  it("joins with commas and CRLF and ends with a line break", () => {
    expect(
      toCsv(
        ["a", "b"],
        [
          [1, "x,y"],
          ["=2", null],
        ],
      ),
    ).toBe('a,b\r\n1,"x,y"\r\n\'=2,\r\n');
  });
  it("works with no rows", () => {
    expect(toCsv(["a"], [])).toBe("a\r\n");
  });
});

// ---- day buckets ----
describe("dayBuckets", () => {
  const now = Date.parse("2026-10-25T12:00:00Z");
  it("returns one bucket per day, oldest first, ending today", () => {
    const b = dayBuckets([], 30, now);
    expect(b).toHaveLength(30);
    expect(b[0].date).toBe("2026-09-26");
    expect(b[29].date).toBe("2026-10-25");
    expect(b.every((x) => x.count === 0)).toBe(true);
  });
  it("counts each timestamp in its UTC day", () => {
    const b = dayBuckets(
      [
        "2026-10-25T00:00:00Z",
        "2026-10-25T23:59:59Z",
        "2026-10-24T10:00:00Z",
        "2026-09-26T00:00:01Z",
      ],
      30,
      now,
    );
    const on = (d: string) => b.find((x) => x.date === d)!.count;
    expect(on("2026-10-25")).toBe(2);
    expect(on("2026-10-24")).toBe(1);
    expect(on("2026-09-26")).toBe(1);
  });
  it("ignores empty, invalid, future and too-old timestamps", () => {
    const b = dayBuckets(
      [
        null,
        undefined,
        "",
        "not a date",
        "2026-11-30T00:00:00Z",
        "2026-09-25T23:59:59Z",
      ],
      30,
      now,
    );
    expect(b.reduce((n, x) => n + x.count, 0)).toBe(0);
  });
  it("crosses month and year ends", () => {
    const b = dayBuckets(
      ["2026-01-01T00:00:00Z"],
      3,
      Date.parse("2026-01-02T05:00:00Z"),
    );
    expect(b.map((x) => x.date)).toEqual([
      "2025-12-31",
      "2026-01-01",
      "2026-01-02",
    ]);
    expect(b.map((x) => x.count)).toEqual([0, 1, 0]);
  });
  it("dayKey is a UTC date", () => {
    expect(dayKey(Date.parse("2026-03-05T23:59:59Z"))).toBe("2026-03-05");
  });
});

// ---- chart scaling ----
describe("layoutBars", () => {
  const data = [
    { date: "2026-10-23", count: 0 },
    { date: "2026-10-24", count: 2 },
    { date: "2026-10-25", count: 4 },
  ];
  it("makes the tallest bar fill the height and scales the others", () => {
    const { max, total, bars } = layoutBars(data, 300, 100, 0);
    expect([max, total]).toEqual([4, 6]);
    expect(bars.map((b) => b.height)).toEqual([0, 50, 100]);
    expect(bars.map((b) => b.y)).toEqual([100, 50, 0]);
    expect(bars.map((b) => b.x)).toEqual([0, 100, 200]);
  });
  it("keeps bars inside the box", () => {
    const { bars } = layoutBars(data, 300, 100, 10);
    for (const b of bars) {
      expect(b.x + b.width).toBeLessThanOrEqual(300);
      expect(b.y + b.height).toBe(100);
      expect(b.height).toBeLessThanOrEqual(100);
    }
  });
  it("shows a small value as a thin but visible bar", () => {
    const { bars } = layoutBars(
      [
        { date: "a", count: 1 },
        { date: "b", count: 1000 },
      ],
      100,
      100,
      0,
      3,
    );
    expect(bars[0].height).toBe(3);
  });
  it("draws nothing for all zeros and for no data", () => {
    expect(layoutBars([{ date: "a", count: 0 }]).bars[0].height).toBe(0);
    expect(layoutBars([]).bars).toEqual([]);
    expect(layoutBars([]).max).toBe(0);
  });
  it("never makes a bar narrower than 1", () => {
    const many = Array.from({ length: 700 }, (_, i) => ({
      date: String(i),
      count: 1,
    }));
    expect(layoutBars(many, 600, 100, 3).bars[0].width).toBe(1);
  });
});

describe("peakOf", () => {
  it("finds the busiest day, or nothing when every day is zero", () => {
    expect(
      peakOf([
        { date: "a", count: 1 },
        { date: "b", count: 5 },
        { date: "c", count: 5 },
      ]),
    ).toEqual({ date: "b", count: 5 });
    expect(peakOf([{ date: "a", count: 0 }])).toBeNull();
    expect(peakOf([])).toBeNull();
  });
});

// ---- display helpers ----
describe("ago", () => {
  const now = Date.parse("2026-10-25T12:00:00Z");
  it("says never for nothing or a bad date", () => {
    expect(ago(null, now)).toBe("never");
    expect(ago(undefined, now)).toBe("never");
    expect(ago("nope", now)).toBe("never");
  });
  it("uses minutes, hours and days", () => {
    expect(ago("2026-10-25T12:00:00Z", now)).toBe("just now");
    expect(ago("2026-10-25T11:55:00Z", now)).toBe("5 min ago");
    expect(ago("2026-10-25T09:00:00Z", now)).toBe("3 h ago");
    expect(ago("2026-10-13T12:00:00Z", now)).toBe("12 days ago");
  });
  it("never goes below zero for a time slightly in the future", () => {
    expect(ago("2026-10-25T12:05:00Z", now)).toBe("just now");
  });
});

describe("dates and resume text", () => {
  it("shortDate is a UTC date, and a dash for nothing", () => {
    expect(shortDate("2026-10-25T23:30:00Z")).toBe("25 Oct 2026");
    expect(shortDate(null)).toBe("—");
    expect(shortDate("bad")).toBe("—");
  });
  it("longDate is empty for nothing", () => {
    expect(longDate(null)).toBe("");
    expect(longDate("2026-10-25T10:00:00Z")).toContain("2026");
  });
  it("stoppedAt", () => {
    expect(stoppedAt(null)).toBe("—");
    expect(stoppedAt({ lesson: 2, step: 3, total: 5 })).toBe(
      "lesson 2, step 3 of 5",
    );
  });
});
