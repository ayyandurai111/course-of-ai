# visual.json: limits and common failures

The checker is `scripts/lib/visual.mjs` in the Course of AI project (`npm run courses:check` runs it). It reads `lesson.md` and `visual.json` together.

## Top level (all required)

`t` title, `sub` one-line subtitle, `min` minutes, `learn` (exactly 3 short strings), `ml` (exactly 3 meter names), `N` boxes, `E` lines, `S` steps, `Q` quiz (at least 1; use 3).

## Boxes (N) and lines (E)

- `N`: `"b0": [x, y, icon, label, colour]`. x from 70 to 530, y from 50 to 270. Icons allowed: q d r m a p o g lock timer trophy heart boom fire cross broken game star. Colours: yel blue org acc2.
- `E`: `"e0": ["b0","b1"]`, a line from one box to another.
- The sample uses 6 boxes in two rows: top row (100,90) (300,90) (500,90), bottom row (500,230) (300,230) (100,230).
- Every line must be used by exactly one step that moves the dot along it. A box that nothing has reached yet cannot start a dot.

## Steps (S)

Each step: `t` title, `p` one sentence, `on` boxes lit, `ed` line lit, `pk` [from, to] (dot), `bub` [box, text, "good"|"bad"|""], `m` three meter values, `src`, optional `d`/`dsrc`, optional `deep`.

- When a step moves the dot, `ed` has exactly that one line and `pk` follows the line's direction. Steps that do not move the dot omit `pk` and use `ed: []`.
- `bub` text: at most 40 characters.
- `src`: one sentence copied from `lesson.md`. Case, spacing, `*` and backticks are ignored, but every other character must match, including punctuation (a comma in the source breaks a quote that ends with a full stop).
- Every number in `t`, `p` and `bub` must appear in `lesson.md` as a whole number (`4.67` needs `4` and `67` there).
- `deep`: a list of sections `{h, p?, li?}` shown under "Go deeper". Free text; numbers and quotes are not checked. The player shows `p` and `li` as plain text: **no tables, no markdown**. Use `li` lists, one item per line. List items must be unique inside a section.
- The symbol explanation goes in the `deep` of the last two steps (formula, formula explanation). Do not use `terms`: the player does not show it.

## Picture of a step (`viz`, ML & DL Engineer category)

Optional on every step. Give it on every step of an ML lesson. The text in it is free, like "Go deeper". The checker (`checkVisual`) refuses wrong shapes. The kinds:

| `k` | Fields | Limits |
|---|---|---|
| `flow` | `items: string[]` | 2 to 5 items, up to 30 letters each |
| `scatter` | `xl`, `yl`, `x: [lo, hi]`, `y: [lo, hi]`, `pts: [[x,y]]`, `test?: [[x,y]]`, `lines?: [{p: [[x,y]], c, dash?, from?}]`, `bars?: {p: [[x,y1,y2]], c}`, `note?` | up to 30 points, lines of 2 to 150 points, `from` has the same number of points as `p` and the line moves from it to `p`. Curves must be computed (fit them with code), not drawn by hand |
| `bars` | `rows: [{l, v: [{n, v, c}]}]` | 1 to 5 rows, 1 to 3 bars per row, `v` of 0 or more |
| `table` | `tables: [{title, cols, rows, foot?}]` | 1 or 2 tables, 2 to 6 columns, up to 12 rows, every row has one value per column |
| `cards` | `items: [{h, l: string[], a, c}]` | 2 to 4 cards, `c` is yel, blue or org |
| `formula` | `rows: [{lhs, rhs, note?}]` | 1 to 4 rows |
| `symbols` | `items: [{s, n, r?, d}]` | 1 to 12; `s` symbol, `n` ONE technical name, `r` reading, `d` meaning and a number example |

Colours `c` for lines, bars and scatter: `good`, `bad`, `pred`, `act`.

Example:

```json
{ "k": "table", "tables": [{ "title": "Good fit: Train (n = 8)", "cols": ["i", "y", "ŷ", "y − ŷ", "(y − ŷ)²"], "rows": [["1", "30", "27.6", "2.4", "5.76"]], "foot": "Σ = 170.32 · Train MSE = 170.32 ÷ 8 ≈ 21.3" }] }
```

## Quiz (Q)

`{q, o: [4 options], ok: index, why}`. One right answer, believable wrong ones, the right index not always the same.

## Size

Under 70,000 bytes.
