// The storyboard of the Professional courses: every step has a panel, the other categories keep the 3D diagram, the
// panels fit on the drawing, and the checker refuses a broken panel.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { checkVisual } from "../../scripts/lib/visual.mjs";
import { panelArt } from "../../apps/web/src/features/visual/storyboardArt.ts";

const root = "courses";
const lessons = (professional) =>
  readdirSync(root).flatMap((course) => {
    const cj = join(root, course, "course.json");
    if (!existsSync(cj)) return [];
    const pro =
      JSON.parse(readFileSync(cj, "utf8")).category === "professional";
    if (pro !== professional) return [];
    return readdirSync(join(root, course))
      .map((l) => join(root, course, l))
      .filter((d) => existsSync(join(d, "visual.json")))
      .map((d) => ({
        d,
        raw: readFileSync(join(d, "visual.json"), "utf8"),
        md: readFileSync(join(d, "lesson.md"), "utf8"),
      }));
  });

test("every Professional lesson has a valid sticky-note sketch", () => {
  const all = lessons(true);
  assert.ok(all.length > 80, `only ${all.length} Professional lessons found`);
  let hand = 0;
  for (const { d, raw, md } of all) {
    const v = JSON.parse(raw);
    checkVisual(raw, md, d); // throws with the reason when a sketch is wrong
    assert.ok(v.sk, `${d} has no sketch`);
    if (!v.sk.auto) hand++;
    v.S.forEach((s, k) =>
      assert.equal(
        s.sb,
        undefined,
        `${d} step ${k + 1}: a sketch lesson has no panels`,
      ),
    );
  }
  assert.ok(hand >= 18, `only ${hand} hand-made sketches`);
});

test("the other categories keep the 3D diagram (no panels, no sketch)", () => {
  for (const { d, raw } of lessons(false)) {
    const v = JSON.parse(raw);
    assert.equal(v.sk, undefined, d);
    for (const s of v.S) assert.equal(s.sb, undefined, d);
  }
});

test("the checker refuses a broken panel", () => {
  // No lesson ships with storyboard panels any more, so take a lesson and give it valid panels.
  const [{ d, md, raw: base }] = lessons(true);
  const withPanels = JSON.parse(base);
  delete withPanels.sk;
  const panel = () => ({
    c: "blue",
    cap: "A caption.",
    mood: "flat",
    say: ["Hi"],
    screen: { h: "Head", l: ["One", "Two"], bad: [0] },
  });
  withPanels.S.forEach((s) => (s.sb = panel()));
  const raw = JSON.stringify(withPanels);
  checkVisual(raw, md, d);
  const break_ = (fn) => {
    const v = JSON.parse(raw);
    fn(v);
    return JSON.stringify(v);
  };
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.S[0].sb.c = "red")),
        md,
        d,
      ),
    /"c" must be/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.S[0].sb.cap = "x".repeat(200))),
        md,
        d,
      ),
    /"cap"/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.S[1].sb.screen.l = ["a", "b", "c", "d"])),
        md,
        d,
      ),
    /up to 3/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.S[2].sb.screen.bad = [9])),
        md,
        d,
      ),
    /does not exist/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => delete v.S[3].sb),
        md,
        d,
      ),
    /every step or on none/,
  );
});

test("the checker refuses a broken sketch", () => {
  const [{ d, raw, md }] = lessons(true).filter(
    (x) => JSON.parse(x.raw).sk.auto,
  );
  const break_ = (fn) => {
    const v = JSON.parse(raw);
    fn(v);
    return JSON.stringify(v);
  };
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.sk.tpl = "spiral")),
        md,
        d,
      ),
    /sk.tpl/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => v.sk.N.pop()),
        md,
        d,
      ),
    /4 notes/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.sk.E = [[0, 7]])),
        md,
        d,
      ),
    /sk.E/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => (v.sk.S[0].on = [9])),
        md,
        d,
      ),
    /"on"/,
  );
  assert.throws(
    () =>
      checkVisual(
        break_((v) => v.sk.S.pop()),
        md,
        d,
      ),
    /every step/,
  );
});
