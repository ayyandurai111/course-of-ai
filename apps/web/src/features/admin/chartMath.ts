// The numbers behind the SVG bar charts. Pure code, so it is unit tested.
export type Bar = {
  x: number;
  y: number;
  width: number;
  height: number;
  value: number;
  label: string;
};

// Lays out one bar per day inside a width x height box. The tallest bar fills the height;
// a day with a value always gets a bar at least `minHeight` high, so a single sign-up is visible.
export function layoutBars(
  data: { date: string; count: number }[],
  width = 600,
  height = 140,
  gap = 3,
  minHeight = 3,
): { max: number; total: number; bars: Bar[] } {
  const max = data.reduce((m, d) => Math.max(m, d.count), 0);
  const total = data.reduce((n, d) => n + d.count, 0);
  if (data.length === 0) return { max, total, bars: [] };
  const slot = width / data.length;
  const barWidth = Math.max(1, slot - gap);
  const bars = data.map((d, i) => {
    const h =
      max === 0 || d.count === 0
        ? 0
        : Math.max(minHeight, Math.round((d.count / max) * height));
    return {
      x: Math.round(i * slot * 100) / 100,
      y: height - h,
      width: Math.round(barWidth * 100) / 100,
      height: h,
      value: d.count,
      label: d.date,
    };
  });
  return { max, total, bars };
}

// "Peak 3 on 20 Oct" for the screen reader and the caption.
export function peakOf(data: { date: string; count: number }[]) {
  let best: { date: string; count: number } | null = null;
  for (const d of data)
    if (d.count > 0 && (!best || d.count > best.count)) best = d;
  return best;
}
