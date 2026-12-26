import { describe, expect, it } from "vitest";
import { courseLinkTarget, planFromSearch, shopRouteFor } from "./routes";

describe("shopRouteFor", () => {
  it("knows the shop pages", () => {
    expect(shopRouteFor("/courses/ai-harness-engineering")).toBeNull();
    expect(shopRouteFor("/checkout/abc/")).toEqual({
      page: "checkout",
      id: "abc",
    });
    expect(shopRouteFor("/payment/success")).toEqual({ page: "success" });
    expect(shopRouteFor("/payment/failed")).toEqual({ page: "failed" });
    expect(shopRouteFor("/purchases")).toEqual({ page: "purchases" });
    expect(shopRouteFor("/contact")).toEqual({ page: "contact" });
    expect(shopRouteFor("/faq")).toEqual({ page: "faq" });
    expect(shopRouteFor("/pricing/")).toEqual({ page: "pricing" });
  });
  it("ignores everything else", () => {
    for (const p of [
      "/",
      "/dashboard",
      "/admin",
      "/courses",
      "/courses/Bad_Id",
      "/courses/a/b",
      "/checkout/../x",
    ])
      expect(shopRouteFor(p)).toBeNull();
  });
});

describe("courseLinkTarget", () => {
  it("forwards an old course page address to its lessons", () => {
    expect(courseLinkTarget("/courses/rag-systems/")).toBe(
      "/learn/rag-systems",
    );
    expect(courseLinkTarget("/courses/Bad_Id")).toBeNull();
    expect(courseLinkTarget("/pricing")).toBeNull();
  });
});

describe("planFromSearch", () => {
  it("accepts a plan id and nothing else", () => {
    expect(planFromSearch("?plan=my-plan")).toBe("my-plan");
    expect(planFromSearch("?plan=<script>")).toBe("");
    expect(planFromSearch("?course=my-course")).toBe("");
    expect(planFromSearch("")).toBe("");
  });
});
