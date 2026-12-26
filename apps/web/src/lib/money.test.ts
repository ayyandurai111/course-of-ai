import { describe, expect, it } from "vitest";
import {
  formatMoney,
  formatPlanPrice,
  isBigChange,
  parsePrice,
  periodLong,
  periodName,
  priceInput,
} from "./money";

describe("formatMoney", () => {
  it("shows rupees without decimals when the amount is whole", () => {
    expect(formatMoney(49900, "INR")).toBe("₹499");
    expect(formatMoney(49950, "inr")).toBe("₹499.50");
  });
  it("shows dollars", () => {
    expect(formatMoney(1999, "USD")).toBe("$19.99");
  });
});

describe("parsePrice", () => {
  it("turns a typed amount into the smallest unit", () => {
    expect(parsePrice("499")).toBe(49900);
    expect(parsePrice(" 499.5 ")).toBe(49950);
    expect(parsePrice("0")).toBe(0);
  });
  it("refuses anything that is not a clean amount", () => {
    for (const bad of ["", "abc", "-5", "1e3", "12.345", "1,000", "99999999"])
      expect(parsePrice(bad)).toBeNull();
  });
});

describe("priceInput", () => {
  it("fills the box", () => {
    expect(priceInput(49900)).toBe("499");
    expect(priceInput(49950)).toBe("499.50");
  });
});

describe("isBigChange", () => {
  const p = (priceCents: number, currency = "INR") => ({
    priceCents,
    currency,
  });
  it("asks for a new price that is 5x more or 5x less, or in another currency", () => {
    expect(isBigChange(p(49900), p(249600))).toBe(true);
    expect(isBigChange(p(49900), p(9979))).toBe(true);
    expect(isBigChange(p(49900, "INR"), p(49900, "USD"))).toBe(true);
  });
  it("does not ask for normal changes, a new price, or going to or from free", () => {
    expect(isBigChange(p(49900), p(59900))).toBe(false);
    expect(isBigChange(p(49900), p(249500))).toBe(false);
    expect(isBigChange(null, p(100))).toBe(false);
    expect(isBigChange(p(0), p(49900))).toBe(false);
    expect(isBigChange(p(49900), p(0))).toBe(false);
  });
});

describe("plan periods", () => {
  it("words the period", () => {
    expect(periodName(1)).toBe("month");
    expect(periodName(3)).toBe("3 months");
    expect(periodName(12)).toBe("year");
    expect(periodLong(12)).toBe("1 year");
    expect(periodLong(6)).toBe("6 months");
    expect(formatPlanPrice(49900, "INR", 1)).toBe("₹499 / month");
  });
});
