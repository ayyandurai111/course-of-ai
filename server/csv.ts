// CSV for the admin export. Pure code, no imports, so it can be unit tested.
//
// Excel and Google Sheets run a cell as a formula when it starts with = + - @ (or a tab / line break).
// A learner controls some cells (their goal), so such cells get a ' in front. They are then shown as plain text.
const FORMULA_START = /^[=+\-@\t\r\n]/;

export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  // A real number such as -5 is safe. Only text is checked (a number in a string is text on purpose).
  if (typeof value !== "number" && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return (
    [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n"
  );
}
