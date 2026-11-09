// A small line diff, used so get_lesson_code can send only what CHANGED since the lesson before.
// No dependencies (the server runs on Cloudflare Workers). Longest-common-subsequence on lines, output in
// the familiar unified format with a few lines of context.

const CONTEXT = 2;
// LCS needs n*m cells. Above this size we do not diff: the caller sends the whole file instead.
const MAX_CELLS = 4_000_000;

type Op = { t: " " | "-" | "+"; line: string };

function lineOps(a: string[], b: string[]): Op[] | null {
  // Trim the common start and end first: most files change in a few places only.
  let s = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let ea = a.length;
  let eb = b.length;
  while (ea > s && eb > s && a[ea - 1] === b[eb - 1]) {
    ea--;
    eb--;
  }
  const A = a.slice(s, ea);
  const B = b.slice(s, eb);
  if (A.length * B.length > MAX_CELLS) return null;

  const w = B.length + 1;
  const lcs = new Uint32Array((A.length + 1) * w);
  for (let i = A.length - 1; i >= 0; i--) {
    for (let j = B.length - 1; j >= 0; j--) {
      lcs[i * w + j] =
        A[i] === B[j]
          ? lcs[(i + 1) * w + j + 1] + 1
          : Math.max(lcs[(i + 1) * w + j], lcs[i * w + j + 1]);
    }
  }
  const ops: Op[] = a.slice(0, s).map((line) => ({ t: " ", line }));
  let i = 0;
  let j = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) {
      ops.push({ t: " ", line: A[i] });
      i++;
      j++;
    } else if (lcs[(i + 1) * w + j] >= lcs[i * w + j + 1]) {
      ops.push({ t: "-", line: A[i++] });
    } else {
      ops.push({ t: "+", line: B[j++] });
    }
  }
  while (i < A.length) ops.push({ t: "-", line: A[i++] });
  while (j < B.length) ops.push({ t: "+", line: B[j++] });
  for (const line of a.slice(ea)) ops.push({ t: " ", line });
  return ops;
}

/** Unified diff of two texts ("" when they are equal), or null when the files are too big to diff. */
export function unifiedDiff(oldText: string, newText: string): string | null {
  if (oldText === newText) return "";
  const ops = lineOps(oldText.split("\n"), newText.split("\n"));
  if (!ops) return null;

  // Mark the lines to show: every change, plus CONTEXT lines around it.
  const show = new Array<boolean>(ops.length).fill(false);
  ops.forEach((op, k) => {
    if (op.t === " ") return;
    for (let d = -CONTEXT; d <= CONTEXT; d++)
      if (ops[k + d]) show[k + d] = true;
  });

  const out: string[] = [];
  let oldNo = 1;
  let newNo = 1;
  let k = 0;
  while (k < ops.length) {
    if (!show[k]) {
      if (ops[k].t !== "+") oldNo++;
      if (ops[k].t !== "-") newNo++;
      k++;
      continue;
    }
    const startOld = oldNo;
    const startNew = newNo;
    const body: string[] = [];
    let nOld = 0;
    let nNew = 0;
    while (k < ops.length && show[k]) {
      const { t, line } = ops[k];
      body.push(t + line);
      if (t !== "+") {
        nOld++;
        oldNo++;
      }
      if (t !== "-") {
        nNew++;
        newNo++;
      }
      k++;
    }
    out.push(`@@ -${startOld},${nOld} +${startNew},${nNew} @@`, ...body);
  }
  return out.join("\n");
}
