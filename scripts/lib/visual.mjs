// Checks one lesson's visual.json before it is uploaded. Same rules as the visual-lessons skill (build.py), so a
// lesson that passes the preview also passes `npm run courses:check`:
//   - the shape is complete and every box, line and icon it names exists,
//   - every step quotes the lesson ("src"), and every number it shows is a number in lesson.md,
//   - the dot follows a drawn line in the right direction, and no line is left unused.
// Why this matters: the visual is written from lesson.md. When lesson.md changes and the visual does not, a quote stops
// matching and the publish fails here, instead of teaching learners something the lesson no longer says.

// The picture codes the player can draw. Each one is a file: apps/web/public/visual/icons/<code>.webp
export const ICONS = [
  "q",
  "d",
  "r",
  "m",
  "a",
  "p",
  "o",
  "g",
  "lock",
  "timer",
  "trophy",
  "heart",
  "boom",
  "fire",
  "cross",
  "broken",
  "game",
  "star",
];

const TOP = ["t", "sub", "min", "ml", "N", "E", "S", "Q", "learn"];
const MAX_BYTES = 70_000; // a visual lesson is small text; a very big one is a mistake (and D1 limits one statement)

const norm = (x) =>
  x.replace(/[*`]/g, "").split(/\s+/).filter(Boolean).join(" ").toLowerCase();

// The lesson text a quote may come from: lesson.md without the lines meant only for the AI teacher.
const lessonText = (md) =>
  norm(
    md
      .split("\n")
      .filter((l) => !l.startsWith("Teacher note"))
      .join("\n"),
  );

// Returns the visual lesson as normal JSON text. Throws an Error that says what to fix.
export function checkVisual(raw, lessonMd, where) {
  const bad = (why) => {
    throw new Error(`${where}/visual.json: ${why}`);
  };
  let L;
  try {
    L = JSON.parse(raw);
  } catch (e) {
    bad(`is not valid JSON (${e.message})`);
  }
  if (!L || typeof L !== "object" || Array.isArray(L))
    bad("must be one JSON object");
  for (const k of TOP) if (!(k in L)) bad(`missing "${k}"`);
  if (
    !Array.isArray(L.ml) ||
    L.ml.length !== 3 ||
    !Array.isArray(L.learn) ||
    L.learn.length !== 3
  )
    bad('"ml" and "learn" need exactly 3 items');
  if (!Array.isArray(L.S) || L.S.length < 1) bad("needs at least one step");
  if (!Array.isArray(L.Q) || L.Q.length < 1)
    bad("needs at least one quiz question");

  for (const [id, n] of Object.entries(L.N)) {
    const [x, y, icon] = n;
    if (!(x >= 70 && x <= 530 && y >= 50 && y <= 270))
      bad(`box ${id} is outside the diagram`);
    if (!ICONS.includes(icon)) bad(`box ${id} uses the unknown icon "${icon}"`);
  }
  const edges = Object.entries(L.E);
  for (const [k, e] of edges)
    if (!(Array.isArray(e) && e.length === 2 && e.every((b) => b in L.N)))
      bad(`line ${k} joins a box that does not exist`);

  const text = lessonText(lessonMd);
  const seen = new Set();
  const used = new Set();
  const targets = new Set(edges.map(([, e]) => e[1]));
  L.S.forEach((s, i) => {
    const at = `step ${i + 1}`;
    if (!Array.isArray(s.m) || s.m.length !== 3)
      bad(`${at}: needs 3 meter values`);
    const pk = s.pk ?? [];
    const bub = s.bub ?? [];
    for (const b of [...(s.on ?? []), ...pk, ...bub.slice(0, 1)])
      if (!(b in L.N)) bad(`${at}: unknown box ${b}`);
    for (const e of s.ed ?? [])
      if (!(e in L.E)) bad(`${at}: unknown line ${e}`);
    if (bub.length && String(bub[1]).length > 40)
      bad(`${at}: bubble text is over 40 characters`);
    if (!s.src || !text.includes(norm(String(s.src))))
      bad(`${at}: "src" is not in lesson.md`);
    const shown = [s.t, s.p, bub[1] ?? ""].join(" ");
    for (const num of shown.match(/\d+/g) ?? [])
      if (!new RegExp(`(?<!\\d)${num}(?!\\d)`).test(text))
        bad(`${at}: the number ${num} is not in lesson.md`);
    const [a, z] = pk;
    if (a && a !== z) {
      const line = edges
        .filter(
          ([, e]) => new Set(e).size === 2 && e.includes(a) && e.includes(z),
        )
        .map(([k]) => k);
      if (
        !line.length ||
        (s.ed ?? [])[0] !== line[0] ||
        (s.ed ?? []).length !== 1
      )
        bad(`${at}: the dot and the highlighted line do not match`);
      if (L.E[line[0]][0] !== a)
        bad(`${at}: the dot moves against the direction of the line`);
      if (!(seen.has(a) || !targets.has(a)))
        bad(`${at}: starts at a box nothing has reached yet`);
      used.add(line[0]);
      seen.add(z);
    }
  });
  if (used.size && used.size !== edges.length)
    bad("some lines are never used by a step");
  // Optional detail fields: every quote must be in lesson.md and every number shown must be a number in lesson.md.
  const quoted = (list, at) => {
    if (!Array.isArray(list) || !list.length)
      bad(`${at}: needs at least one quote in "src"`);
    for (const q of list)
      if (typeof q !== "string" || !text.includes(norm(q)))
        bad(`${at}: the quote "${String(q).slice(0, 40)}" is not in lesson.md`);
  };
  const noNew = (shown, at) => {
    for (const num of shown.match(/\d+/g) ?? [])
      if (!new RegExp(`(?<!\\d)${num}(?!\\d)`).test(text))
        bad(`${at}: the number ${num} is not in lesson.md`);
  };
  L.S.forEach((s, i) => {
    if (s.d === undefined && s.dsrc === undefined) return;
    if (typeof s.d !== "string" || !s.d.trim())
      bad(`step ${i + 1}: "d" must be text`);
    quoted(s.dsrc, `step ${i + 1} "dsrc"`);
    noNew(s.d, `step ${i + 1} "d"`);
  });
  // "Go deeper" of one step: same rules as the lesson-level "more" below.
  // A "Go deeper" section of a step is written to stand on its own, so it may teach more than lesson.md says:
  // quotes in "src" are optional (checked when present) and its numbers are free. It still needs a heading and some text.
  const section = (m, at) => {
    if (!m?.h) bad(`${at}: needs "h"`);
    if (!m.p && !(Array.isArray(m.li) && m.li.length) && !m.code)
      bad(`${at}: needs "p", "li" or "code"`);
    if (m.code !== undefined && (typeof m.code !== "string" || !m.code.trim()))
      bad(`${at}: "code" must be text`);
    if (m.after !== undefined && typeof m.after !== "string")
      bad(`${at}: "after" must be text`);
    if (m.src !== undefined) quoted(m.src, at);
  };
  L.S.forEach((s, i) => {
    if (s.deep === undefined) return;
    if (!Array.isArray(s.deep) || !s.deep.length)
      bad(`step ${i + 1}: "deep" must be a list of sections`);
    s.deep.forEach((m, k) => section(m, `step ${i + 1} deep section ${k + 1}`));
  });
  // The picture of a step in the machine-learning category (apps/web/src/features/visual/MlStage.tsx). Plain data only:
  // kinds, colours, sizes and finite numbers are checked here; the text is free (like "Go deeper") and may teach more than lesson.md.
  const COLOURS = ["good", "bad", "pred", "act"];
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  const pair = (p) => Array.isArray(p) && p.length === 2 && p.every(num);
  const txt = (x, max = 160) =>
    typeof x === "string" && x.trim() && x.length <= max;
  const vizCheck = (z, at) => {
    const list = (a, min, max, what) => {
      if (!Array.isArray(a) || a.length < min || a.length > max)
        bad(`${at}: ${what} needs ${min} to ${max} items`);
    };
    if (!z || typeof z !== "object") bad(`${at}: "viz" must be an object`);
    switch (z.k) {
      case "flow":
        list(z.items, 2, 5, "flow items");
        if (!z.items.every((x) => txt(x, 30)))
          bad(`${at}: flow items are 1 to 30 letters`);
        break;
      case "scatter": {
        if (!txt(z.xl, 40) || !txt(z.yl, 40))
          bad(`${at}: scatter needs "xl" and "yl"`);
        if (!pair(z.x) || !pair(z.y) || z.x[0] >= z.x[1] || z.y[0] >= z.y[1])
          bad(`${at}: scatter "x" and "y" are [low, high] ranges`);
        list(z.pts, 1, 30, "scatter points");
        if (
          !z.pts.every(pair) ||
          (z.test &&
            !(
              Array.isArray(z.test) &&
              z.test.length <= 30 &&
              z.test.every(pair)
            ))
        )
          bad(`${at}: points are [x, y] numbers`);
        for (const l of z.lines ?? []) {
          list(l.p, 2, 150, "line points");
          if (!l.p.every(pair) || !COLOURS.includes(l.c))
            bad(
              `${at}: a line needs [x, y] points and a colour (${COLOURS.join(", ")})`,
            );
          if (
            l.from !== undefined &&
            !(
              Array.isArray(l.from) &&
              l.from.length === l.p.length &&
              l.from.every(pair)
            )
          )
            bad(
              `${at}: a moving line's "from" must have as many points as "p"`,
            );
        }
        if (
          z.bars &&
          !(
            COLOURS.includes(z.bars.c) &&
            Array.isArray(z.bars.p) &&
            z.bars.p.length <= 30 &&
            z.bars.p.every(
              (b) => Array.isArray(b) && b.length === 3 && b.every(num),
            )
          )
        )
          bad(`${at}: bars are [x, y1, y2] with a colour`);
        if (z.note !== undefined && !txt(z.note, 60))
          bad(`${at}: scatter "note" is at most 60 letters`);
        break;
      }
      case "bars":
        list(z.rows, 1, 5, "bar rows");
        for (const r of z.rows) {
          list(r.v, 1, 3, "bars in a row");
          if (
            !txt(r.l, 30) ||
            !r.v.every(
              (b) =>
                txt(b.n, 20) && num(b.v) && b.v >= 0 && COLOURS.includes(b.c),
            )
          )
            bad(
              `${at}: a bar needs a name, a number of 0 or more and a colour`,
            );
        }
        break;
      case "table":
        list(z.tables, 1, 2, "tables");
        for (const t of z.tables) {
          list(t.cols, 2, 6, "table columns");
          list(t.rows, 1, 12, "table rows");
          if (
            !txt(t.title, 60) ||
            !t.cols.every((c) => txt(c, 20)) ||
            !t.rows.every(
              (r) =>
                Array.isArray(r) &&
                r.length === t.cols.length &&
                r.every((c) => typeof c === "string" || num(c)),
            )
          )
            bad(`${at}: every table row needs one value for each column`);
          if (t.foot !== undefined && !txt(t.foot, 160))
            bad(`${at}: table "foot" is at most 160 letters`);
        }
        break;
      case "cards":
        list(z.items, 2, 4, "cards");
        for (const c of z.items) {
          list(c.l, 1, 4, "card lines");
          if (
            !txt(c.h, 30) ||
            !txt(c.a, 60) ||
            !c.l.every((x) => txt(x, 40)) ||
            !["yel", "blue", "org"].includes(c.c)
          )
            bad(
              `${at}: a card needs a heading, short lines, an action and a colour (yel, blue, org)`,
            );
        }
        break;
      case "formula":
        list(z.rows, 1, 4, "formula rows");
        if (
          !z.rows.every(
            (r) =>
              txt(r.lhs, 40) &&
              txt(r.rhs, 80) &&
              (r.note === undefined || txt(r.note)),
          )
        )
          bad(`${at}: a formula row needs "lhs" and "rhs"`);
        break;
      case "symbols":
        list(z.items, 1, 12, "symbols");
        if (
          !z.items.every(
            (x) =>
              txt(x.s, 12) &&
              txt(x.n, 60) &&
              txt(x.d, 240) &&
              (x.r === undefined || txt(x.r, 60)),
          )
        )
          bad(
            `${at}: a symbol needs "s", "n" (one technical name) and "d" (meaning and a number example)`,
          );
        break;
      default:
        bad(`${at}: unknown picture kind "${z.k}"`);
    }
  };
  L.S.forEach((s, i) => {
    if (s.viz !== undefined) vizCheck(s.viz, `step ${i + 1} viz`);
  });
  // The sticky-note sketch (Professional courses, made by scripts/import-sketches.mjs): the layout, 4 notes, the arrows and
  // what happens at each step. Its notes are drawn on a small board, so their text must be short.
  if (L.sk !== undefined) {
    const k = L.sk;
    const TPL = [
      "stairs",
      "belt",
      "gate",
      "tree",
      "funnel",
      "cycle",
      "check",
      "kit",
      "pile",
      "hub",
      "road",
      "versus",
      "pyramid",
      "matrix",
      "arc",
      "spine",
    ];
    if (!k || typeof k !== "object" || !TPL.includes(k.tpl))
      bad(`"sk.tpl" must be one of ${TPL.join(", ")}`);
    if (k.auto !== undefined && k.auto !== true)
      bad('"sk.auto" must be true or left out');
    if (!Array.isArray(k.N) || k.N.length !== 4) bad('"sk.N" must be 4 notes');
    k.N.forEach((n, j) => {
      if (
        !Array.isArray(n) ||
        typeof n[0] !== "string" ||
        !n[0] ||
        n[0].length > 30
      )
        bad(`"sk.N" note ${j + 1}: needs a title of 1 to 30 letters`);
      if (!["yel", "blue", "org", "pur", "acc2", ""].includes(n[1]))
        bad(`"sk.N" note ${j + 1}: colour must be yel, blue, org, pur or acc2`);
      if (typeof n[2] !== "string" || n[2].length > 40)
        bad(`"sk.N" note ${j + 1}: the small text can be at most 40 letters`);
    });
    const idx = (x) => Number.isInteger(x) && x >= 0 && x < 4;
    if (
      !Array.isArray(k.E) ||
      k.E.some((e) => !Array.isArray(e) || !idx(e[0]) || !idx(e[1]))
    )
      bad('"sk.E" must be pairs of note numbers (0 to 3)');
    if (!Array.isArray(k.S) || k.S.length !== L.S.length)
      bad('"sk.S" must have one entry for every step');
    k.S.forEach((s, j) => {
      const at = `"sk.S" step ${j + 1}`;
      if (!Array.isArray(s.on) || s.on.some((x) => !idx(x)))
        bad(`${at}: "on" must list note numbers`);
      if (
        s.pk !== null &&
        !(Array.isArray(s.pk) && idx(s.pk[0]) && idx(s.pk[1]))
      )
        bad(`${at}: "pk" must be null or a pair of note numbers`);
      if (s.tag !== null) {
        if (
          !Array.isArray(s.tag) ||
          typeof s.tag[1] !== "string" ||
          !s.tag[1] ||
          s.tag[1].length > 40
        )
          bad(
            `${at}: "tag" must be [note number, text of up to 40 letters, kind]`,
          );
        if (!["", "bad", "good"].includes(s.tag[2]))
          bad(`${at}: tag kind must be "", "bad" or "good"`);
      }
    });
  }
  // Storyboard panels (Professional courses, made by scripts/gen-storyboards.mjs). All text is shown on a small drawing,
  // so it must be short. A lesson either has a panel for every step or for none.
  const withPanel = L.S.filter((s) => s.sb !== undefined).length;
  if (withPanel && withPanel !== L.S.length)
    bad('"sb" (the storyboard panel) must be on every step or on none');
  L.S.forEach((s, i) => {
    if (s.sb === undefined) return;
    const at = `step ${i + 1} "sb"`;
    const p = s.sb;
    const text = (x, max, what) => {
      if (typeof x !== "string" || !x.trim() || x.length > max)
        bad(`${at}: ${what} must be text of 1 to ${max} letters`);
    };
    const bubble = (x, max, what, optional) => {
      if (x === undefined && optional) return;
      if (!Array.isArray(x) || x.length < 1 || x.length > 2)
        bad(`${at}: ${what} must be 1 or 2 short lines`);
      x.forEach((l) => text(l, max, `a line of ${what}`));
    };
    if (!p || typeof p !== "object") bad(`${at}: must be an object`);
    if (!["blue", "yel", "org", "acc2"].includes(p.c))
      bad(`${at}: "c" must be blue, yel, org or acc2`);
    if (!["smile", "flat", "worry"].includes(p.mood))
      bad(`${at}: "mood" must be smile, flat or worry`);
    text(p.cap, 130, '"cap"');
    bubble(p.say, 20, '"say"');
    bubble(p.think, 20, '"think"', true);
    bubble(p.tag, 12, '"tag"', true);
    if (!p.screen || typeof p.screen !== "object") bad(`${at}: needs "screen"`);
    text(p.screen.h, 24, '"screen.h"');
    if (!Array.isArray(p.screen.l) || p.screen.l.length > 3)
      bad(`${at}: "screen.l" must be a list of up to 3 labels`);
    p.screen.l.forEach((l) => text(l, 28, 'a "screen.l" label'));
    for (const n of p.screen.bad ?? [])
      if (!Number.isInteger(n) || n < 0 || n >= p.screen.l.length)
        bad(`${at}: "screen.bad" points to a label that does not exist`);
  });
  if (L.terms !== undefined) {
    if (!Array.isArray(L.terms)) bad('"terms" must be a list');
    L.terms.forEach((t, i) => {
      if (!t?.w || !t?.d) bad(`term ${i + 1}: needs "w" and "d"`);
      quoted([t.src], `term ${i + 1}`);
      noNew(`${t.w} ${t.d}`, `term ${i + 1}`);
    });
  }
  if (L.more !== undefined) {
    if (!Array.isArray(L.more)) bad('"more" must be a list');
    L.more.forEach((m, i) => {
      if (!m?.h) bad(`section ${i + 1}: needs "h"`);
      if (!m.p && !(Array.isArray(m.li) && m.li.length))
        bad(`section ${i + 1}: needs "p" or "li"`);
      quoted(m.src, `section ${i + 1}`);
      noNew([m.h, m.p ?? "", ...(m.li ?? [])].join(" "), `section ${i + 1}`);
    });
  }
  for (const q of L.Q)
    if (!(Number.isInteger(q.ok) && q.ok >= 0 && q.ok < q.o.length))
      bad("a quiz answer points to an option that does not exist");

  const text2 = JSON.stringify(L); // one stable text, so an unchanged visual never looks changed to the database
  if (Buffer.byteLength(text2) > MAX_BYTES)
    bad(`is ${Buffer.byteLength(text2)} bytes; keep it under ${MAX_BYTES}`);
  return text2;
}
