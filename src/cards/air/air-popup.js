// The air quality popup.

// Air: each room just as on the card (its name plate on its mood bar, its reading box joined to the now
// dot), with the card's graphs drawn big: the day's CO₂, then its dust (PM2.5) in the same style.

import { num, provider } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { esc } from "../../lib/dom.js";
import { DAY, MIN } from "../../lib/format.js";
import { openModal } from "../../lib/popup.js";
import { mixHex } from "../../lib/series.js";
import { airAxis, airChart } from "./air-chart.js";
import { AIR_INK, AIR_WORD, airFace, airRoom, placeAirLinks } from "./air.js";

const PM_MAX = 50;
const pmColor = (v) =>
  v <= 12
    ? "#5bb85a"
    : v <= 35
      ? mixHex("#5bb85a", "#e4b42a", (v - 12) / 23)
      : mixHex("#e4b42a", "#e2603a", Math.min(1, (v - 35) / 30));
const pmHist = {}; // pm2.5 entity -> { at, pts }

export function openAirPopup() {
  const axis = airAxis();
  const fmt = (x, dp = 0) => (x == null ? "—" : x.toFixed(dp));
  const PM = { min: 0, max: PM_MAX, color: pmColor };
  const secs = C.airQuality.map(airRoom).map((a, i) => {
    const { r, v, l, cause } = a;
    return `<div class="aq-sec aq-big" style="--mood:${AIR_INK[l]}"><span class="aq-nm">${esc(r.name)}</span>
      <div class="aq-read"><span class="aq-state" style="--ink:${AIR_INK[l]}">${airFace(l, 14)}${AIR_WORD[cause][l]}</span><span class="aq-vl" title="Temperature">${fmt(v.temperature, 1)}°</span><span class="aq-vl" title="Humidity">${fmt(v.humidity)}%</span></div>
      <div class="aq-g"><span class="aq-gl">CO₂ <b>${fmt(v.co2)}</b> ppm</span><div class="aq-chart">${airChart(a.pts, v.co2, `p${i}`)}</div>${axis}</div>
      <div class="aq-g"><span class="aq-gl">Dust · PM2.5 <b>${fmt(v.pm25)}</b> µg/m³</span><div class="aq-chart" data-pm="${i}">${airChart(pmHist[r.pm25]?.pts ?? [], v.pm25, `pm${i}`, PM)}</div>${axis}</div>
    </div>`;
  });
  openModal("Air Quality", `<div class="aq-pop">${secs.join("")}</div>`, {
    onOpen: (body) => {
      requestAnimationFrame(placeAirLinks);
      // The dust's day, fetched when the popup opens (the card doesn't need it).
      C.airQuality.forEach(async (r, i) => {
        if (!r.pm25) return;
        if (Date.now() - (pmHist[r.pm25]?.at ?? 0) > 5 * MIN)
          pmHist[r.pm25] = {
            at: Date.now(),
            pts: await provider.fetchHistory(r.pm25, new Date(Date.now() - DAY)).catch(() => []),
          };
        const el = body.querySelector(`[data-pm="${i}"]`);
        if (el) el.innerHTML = airChart(pmHist[r.pm25].pts, num(r.pm25), `pm${i}`, PM);
      });
    },
  });
}
