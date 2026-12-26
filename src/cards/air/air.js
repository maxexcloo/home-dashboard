// The air quality card.

import { num, provider } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, esc, setHTML } from "../../lib/dom.js";
import { DAY, MIN } from "../../lib/format.js";
import { airAxis, airChart } from "./air-chart.js";

const level = (v, good, ok) => (v == null ? null : v <= good ? 0 : v <= ok ? 1 : 2);

const AIR_LEVEL = {
  pm25: (v) => level(v, 12, 35),
  co2: (v) => level(v, 800, 1200),
  voc: (v) => level(v, 220, 660),
};

function roomAir(r) {
  const v = Object.fromEntries(
    ["pm25", "co2", "voc", "temperature", "humidity"].map((k) => [k, num(r[k])]),
  );
  const lv = Object.fromEntries(Object.entries(AIR_LEVEL).map(([k, lvl]) => [k, lvl(v[k])]));
  const rated = Object.values(lv).filter((x) => x != null);
  return { v, lv, overall: rated.length ? Math.max(...rated) : null };
}

// The card: each room's day of CO₂ as a line (on one shared scale, so the rooms compare), its mood word and colour,
// and its temperature and humidity. (Dust shows in the mood word, "Dusty", when it matters.)
export const AIR_WORD = {
  co2: ["Fresh", "Stuffy", "Very Stuffy"],
  pm25: ["Clean", "Dusty", "Very Dusty"],
  voc: ["Fresh", "Stale", "Very Stale"],
};

export const AIR_INK = ["#3f9a43", "#c98a12", "#d63a26"];
const airHist = {}; // co2 entity -> { at, pts: [{t, v}] }

export const airFace = (l, size) => {
  const mouth = [
    "M8 14.2c1.1 1.4 2.4 2 4 2s2.9-.6 4-2",
    "M8.5 15h7",
    "M8 16.2c1.1-1.4 2.4-2 4-2s2.9.6 4 2",
  ][l];
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="${mouth}"/><circle cx="9" cy="9.6" r="0.6" fill="currentColor"/><circle cx="15" cy="9.6" r="0.6" fill="currentColor"/></svg>`;
};

// What a room's state is, what's driving it, and its day so far.
export function airRoom(r) {
  const { v, lv, overall } = roomAir(r);
  const l = overall ?? 0;
  const cause = lv.co2 === l ? "co2" : lv.pm25 === l ? "pm25" : lv.voc === l ? "voc" : "co2";
  return { r, v, l, cause, pts: airHist[r.co2]?.pts ?? [] };
}

export async function refreshAirHistory(force = false) {
  const end = Date.now();
  await Promise.all(
    C.airQuality
      .filter((r) => r.co2 && (force || end - (airHist[r.co2]?.at ?? 0) >= 5 * MIN))
      .map(async (r) => {
        airHist[r.co2] = { at: end, pts: airHist[r.co2]?.pts ?? [] };
        airHist[r.co2].pts = await provider
          .fetchHistory(r.co2, new Date(end - DAY))
          .catch(() => airHist[r.co2].pts);
      }),
  );
  renderAir();
}

export function renderAir() {
  const el = $("#air");
  const axis = airAxis();
  const secs = C.airQuality
    .map(airRoom)
    .map((a, i) => {
      const { r, v, l, cause } = a;
      const fmt = (x, dp = 0) => (x == null ? "—" : x.toFixed(dp));
      return `<div class="aq-sec" style="--mood:${AIR_INK[l]}"><span class="aq-nm">${esc(r.name)}</span>
        <div class="aq-chart">${airChart(a.pts, v.co2, i)}</div>${axis}
        <div class="aq-read"><span class="aq-state" style="--ink:${AIR_INK[l]}">${airFace(l, 14)}${AIR_WORD[cause][l]}</span><span class="aq-vl" title="Temperature">${fmt(v.temperature, 1)}°</span><span class="aq-vl" title="Humidity">${fmt(v.humidity)}%</span></div></div>`;
    })
    .join("");
  if (setHTML(el, secs)) placeAirLinks();
}

// The dashed line from the middle of each room's reading box, on a slant, to the now dot at the end of its graph.
// It's measured after layout (the dot's height depends on the reading), inside the graph where the dot is.
export function placeAirLinks() {
  document.querySelectorAll("#air .aq-sec, .aq-pop .aq-sec").forEach((sec) => {
    const box = sec.querySelector(".aq-read"),
      chart = sec.querySelector(".aq-chart"),
      dot = sec.querySelector(".aq-dot");
    if (!box || !chart || !dot) return;
    const c = chart.getBoundingClientRect(),
      n = box.getBoundingClientRect(),
      t = dot.getBoundingClientRect(),
      k = chart.offsetWidth / c.width || 1;
    let ln = chart.querySelector(".aq-link");
    if (!ln) {
      chart.insertAdjacentHTML("beforeend", `<svg class="aq-link"><path/></svg>`);
      ln = chart.querySelector(".aq-link");
    }
    const x0 = (n.left + n.width / 2 - c.left) * k,
      y0 = (n.bottom - c.top) * k + 1,
      x1 = (t.left + t.width / 2 - c.left) * k,
      y1 = (t.top + t.height / 2 - c.top) * k;
    const L = Math.hypot(x1 - x0, y1 - y0),
      f = L > 4.5 ? (L - 4.5) / L : 0; // stop just short of the dot
    ln.firstChild.setAttribute(
      "d",
      `M${x0.toFixed(1)} ${y0.toFixed(1)}L${(x0 + (x1 - x0) * f).toFixed(1)} ${(y0 + (y1 - y0) * f).toFixed(1)}`,
    );
  });
}

addEventListener("resize", placeAirLinks);
document.fonts?.ready.then(placeAirLinks);
