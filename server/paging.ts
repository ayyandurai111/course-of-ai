// Splits a long tool reply into parts that each fit under a size limit. PURE: no database, no I/O.
//
// Why: AI apps cut long MCP replies (Codex keeps only the two ends of a long one, Copilot CLI has been reported to
// cut after about 10 KB, Claude Code warns at 10 000 tokens). A cut in the middle can remove the "STOP" lines of a lesson.
// So no reply of ours is longer than MAX_REPLY_CHARS: a longer text is sent as parts, and the AI asks for the next part.
//
// The split is deterministic (the same text always gives the same parts), so a part can be asked for again later.

// A part is at most this many characters. Under 10 KB (10 240 bytes) even when a learner's goal is written in a script
// that needs 3 bytes per character (a goal is at most 500 characters), because Copilot CLI has been reported to cut at 10 KB.
export const MAX_REPLY_CHARS = 8500;
// A reply that joins two texts (the end of one lesson and the first step of the next) is sent as ONE reply only below this size.
export const MAX_JOINED_CHARS = 9500;

// Break at the largest natural boundary that fits: a blank line, then a line break, then (last resort) a hard cut.
export function paginate(
  text: string,
  max: number = MAX_REPLY_CHARS,
): string[] {
  if (max < 1) throw new Error("max must be at least 1");
  if (text.length <= max) return [text];

  // 1. Pieces no longer than `max`: blank-line blocks first, over-long blocks by line, over-long lines by hard cut.
  const pieces: string[] = [];
  for (const block of text.split("\n\n")) {
    if (block.length <= max) {
      pieces.push(block);
      continue;
    }
    for (const line of block.split("\n")) {
      if (line.length <= max) {
        pieces.push(line);
        continue;
      }
      for (let i = 0; i < line.length; i += max)
        pieces.push(line.slice(i, i + max));
    }
  }

  // 2. Fill each part greedily. A piece that came from a blank-line block is joined with a blank line (a small cost:
  //    pieces split out of a long block are rejoined with a blank line too, which only adds whitespace).
  const parts: string[] = [];
  let current = "";
  for (const piece of pieces) {
    const joined = current === "" ? piece : `${current}\n\n${piece}`;
    if (joined.length <= max) {
      current = joined;
    } else {
      if (current !== "") parts.push(current);
      current = piece;
    }
  }
  if (current !== "") parts.push(current);
  return parts;
}

// The line added to a part, so the AI knows whether there is more and what to call.
export function partNote(part: number, total: number, tool: string): string {
  if (total <= 1) return "";
  return part < total
    ? `\n\n[Part ${part} of ${total}. This is NOT everything. Call ${tool} with part: ${part + 1} now, and go on until the last part, BEFORE you write any file.]`
    : `\n\n[Part ${part} of ${total}, the last part. You now have everything.]`;
}
