import { describe, expect, it } from "vitest";
import { isPrivatePath } from "./meta";

describe("isPrivatePath", () => {
  it("marks account and payment pages as private", () => {
    for (const p of [
      "/admin",
      "/admin/orders",
      "/dashboard",
      "/checkout/x",
      "/payment/success",
      "/purchases",
      "/oauth/consent",
    ])
      expect(isPrivatePath(p)).toBe(true);
  });
  it("keeps public pages public", () => {
    for (const p of [
      "/",
      "/faq",
      "/contact",
      "/courses/rag-systems",
      "/privacy",
      "/dashboardx",
    ])
      expect(isPrivatePath(p)).toBe(false);
  });
});
