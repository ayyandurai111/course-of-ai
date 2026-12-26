import { describe, expect, it } from "vitest";
import { bootKind } from "./bootKind";

describe("bootKind (which grey outline shows while a page loads)", () => {
  it("/learn: a signed-in learner gets the lesson outline, never the login one", () => {
    expect(bootKind("/learn/rag-systems/3", true, false)).toBe("visual");
    expect(bootKind("/learn/rag-systems", true, false)).toBe("visual");
  });
  it("/learn: a visitor gets the login outline", () => {
    expect(bootKind("/learn/rag-systems/3", false, false)).toBe("login");
  });
  it("signed-in learners get the dashboard outline on /, /login and /dashboard", () => {
    for (const p of ["/", "/login", "/login/", "/dashboard", "/dashboard/"])
      expect(bootKind(p, true, false)).toBe("dashboard");
  });
  it("visitors get landing on / and login on /login and /dashboard", () => {
    expect(bootKind("/", false, false)).toBe("landing");
    expect(bootKind("/login", false, false)).toBe("login");
    expect(bootKind("/dashboard", false, false)).toBe("login");
  });
  it("study, admin, consent and shop pages keep their own outlines", () => {
    expect(bootKind("/study", true, false)).toBe("study");
    expect(bootKind("/study", false, false)).toBe("login");
    expect(bootKind("/admin", true, true)).toBe("admin");
    expect(bootKind("/admin", true, false)).toBe("dashboard");
    expect(bootKind("/oauth/consent", false, false)).toBe("consent");
    expect(bootKind("/checkout/x", false, false, "checkout")).toBe("checkout");
    expect(bootKind("/purchases", false, false, "purchases")).toBe("purchases");
    expect(bootKind("/success", false, false, "success")).toBe("result");
  });
});
