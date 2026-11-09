import { describe, expect, it } from "vitest";
import { courseFromSearch, shopRouteFor } from "./routes";

describe("shopRouteFor", () => {
  it("knows the shop pages", () => {
    expect(shopRouteFor("/courses/ai-harness-engineering")).toEqual({
      page: "course",
      id: "ai-harness-engineering",
    });
    expect(shopRouteFor("/checkout/abc/")).toEqual({
      page: "checkout",
      id: "abc",
    });
    expect(shopRouteFor("/payment/success")).toEqual({ page: "success" });
    expect(shopRouteFor("/payment/failed")).toEqual({ page: "failed" });
    expect(shopRouteFor("/purchases")).toEqual({ page: "purchases" });
    expect(shopRouteFor("/contact")).toEqual({ page: "contact" });
    expect(shopRouteFor("/faq")).toEqual({ page: "faq" });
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

describe("courseFromSearch", () => {
  it("accepts a course id and nothing else", () => {
    expect(courseFromSearch("?course=my-course")).toBe("my-course");
    expect(courseFromSearch("?course=<script>")).toBe("");
    expect(courseFromSearch("")).toBe("");
  });
});
