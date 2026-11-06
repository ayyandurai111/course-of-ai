// server/diff.ts: the diff must be exact. Applying it to the old text must give the new text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { unifiedDiff } from "../../server/diff.ts";

function apply(oldText, diff) {
  const old = oldText.split("\n");
  const out = [];
  let pos = 0; // next old line (0-based)
  const lines = diff.split("\n");
  for (let i = 0; i < lines.length;) {
    const m = /^@@ -(\d+),(\d+) \+(\d+),(\d+) @@$/.exec(lines[i]);
    assert.ok(m, `hunk header expected, got: ${lines[i]}`);
    const start = Number(m[1]) - 1;
    while (pos < start) out.push(old[pos++]);
    i++;
    while (i < lines.length && !lines[i].startsWith("@@ ")) {
      const t = lines[i][0];
      const text = lines[i].slice(1);
      if (t === " ") {
        assert.equal(old[pos], text);
        out.push(old[pos++]);
      } else if (t === "-") {
        assert.equal(old[pos], text);
        pos++;
      } else out.push(text);
      i++;
    }
  }
  while (pos < old.length) out.push(old[pos++]);
  return out.join("\n");
}

const lines = (n, f = (i) => `line ${i}`) =>
  Array.from({ length: n }, (_, i) => f(i)).join("\n");

test("equal texts give an empty diff", () => {
  assert.equal(unifiedDiff("a\nb", "a\nb"), "");
});

test("applying the diff to the old text gives the new text", () => {
  const cases = [
    [
      lines(50),
      lines(50, (i) => (i === 10 || i === 40 ? `changed ${i}` : `line ${i}`)),
    ],
    [lines(30), lines(30) + "\nadded at the end"],
    [lines(30), "added at the start\n" + lines(30)],
    [
      lines(30),
      lines(30)
        .split("\n")
        .filter((_, i) => i % 7 !== 0)
        .join("\n"),
    ],
    ["only\none", "completely\ndifferent\ntext\nhere"],
    ["x", ""],
    ["", "x\ny"],
  ];
  for (const [a, b] of cases) assert.equal(apply(a, unifiedDiff(a, b)), b);
});

test("a small change gives a small diff", () => {
  const a = lines(200);
  const b = a.replace("line 100", "line one hundred");
  const d = unifiedDiff(a, b);
  assert.ok(d.length < 150, `diff is ${d.length} chars`);
});

test("files too big to diff return null, so the caller sends the whole file", () => {
  const a = lines(3000);
  const b = lines(3000, (i) => `other ${i}`);
  assert.equal(unifiedDiff(a, b), null);
});
