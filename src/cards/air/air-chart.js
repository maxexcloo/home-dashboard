// The air graphs: a day's readings as a line coloured by how good they were.

import { DAY, homeTz, HOUR, MIN } from "../../lib/format.js";
import { bucket, mixHex, smoothPath } from "../../lib/series.js";

const CO2_MIN = 300,
  CO2_MAX = 1600;
const co2Color = (v) =>
  v <= 600
    ? "#5bb85a"
    : v <= 900
      ? mixHex("#5bb85a", "#e4b42a", (v - 600) / 300)
      : mixHex("#e4b42a", "#e2603a", Math.min(1, (v - 900) / 500));

// The day's CO₂ as a smooth line, coloured along its length by how fresh it was, ending in a small dot at now.
export function airChart(pts, now, i, { min = CO2_MIN, max = CO2_MAX, color = co2Color } = {}) {
  const end = Date.now(),
    start = end - DAY,
    w = 300,
    h = 60;
  const vals = [
    ...bucket(
      pts.filter((p) => p.t >= start),
      start,
      15 * MIN,
    ),
    ...(now != null ? [{ t: end, v: now }] : []),
  ];
  if (vals.length < 2) return "";
  const xy = vals.map((p) => [
    ((p.t - start) / DAY) * w,
    h - ((Math.min(Math.max(p.v, min), max) - min) / (max - min)) * h,
  ]);
  const id = `aq-line-${i}`;
  const d = smoothPath(xy);
  const stops = vals
    .map(
      (p, i) => `<stop offset="${((xy[i][0] / w) * 100).toFixed(1)}%" stop-color="${color(p.v)}"/>`,
    )
    .join("");
  const [lx, ly] = xy.at(-1),
    last = color(vals.at(-1).v);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="${w}" y1="0" y2="0">${stops}</linearGradient></defs>
    <path d="${d}L${lx},${h}L${xy[0][0]},${h}Z" fill="url(#${id})" opacity="0.16" class="aq-fill"/>
    <line x1="${lx}" x2="${lx}" y1="0" y2="${h}" stroke="${last}" stroke-width="1" opacity="0.45" vector-effect="non-scaling-stroke"/>
    <path d="${d}" fill="none" stroke="url(#${id})" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    <i class="aq-dot" style="top:calc(${((ly / h) * 100).toFixed(1)}% - 2.5px);background:${last}"></i>`;
}

// The hours under the chart, every six hours back from now in home time.
export function airAxis() {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: homeTz, hour: "numeric", hour12: true });
  return `<div class="aq-axis">${[24, 18, 12, 6].map((k) => `<span>${f.format(new Date(Date.now() - k * HOUR)).replace(" ", "")}</span>`).join("")}<b>NOW</b></div>`;
}
