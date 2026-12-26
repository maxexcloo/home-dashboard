// The weather popup: the card's sky, big, and the week ahead.

// Weather: the card's pixel sky (both cities, their landmarks and weather) painted big across the top,
// each city's now on it; then the week, in pixel letters, with pixel icons and pixel temperature bars.

import { st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { esc } from "../../lib/dom.js";
import { round, timeParts, utcOffset, weekday } from "../../lib/format.js";
import { openModal } from "../../lib/popup.js";
import { drawSky, isDarkPhase } from "./city-sky.js";
import { forecasts, windKmh, wx, wxView } from "./conditions.js";
import { pickScene, pxIcon } from "./pixel-weather.js";
import { skySides } from "./weather.js";

export function openForecastPopup() {
  const now = new Date();
  // West to east, as on the card (its sky is painted in that order).
  const cities = C.cities.slice().sort((a, b) => utcOffset(a.tz, now) - utcOffset(b.tz, now));
  const heads = cities.map((c, i) => {
    const w = st(c.weather),
      a = w?.attributes ?? {};
    const { state, label } = wxView(c, w),
      kmh = windKmh(a);
    const { time, ampm } = timeParts(now, c.tz);
    const dark = skySides?.[i] && isDarkPhase(skySides[i].phase);
    return `<div class="wx2-now${i ? " r" : ""}${dark ? " dark" : ""}"><span class="wx2-city">${esc(c.label)} <i>${time} ${ampm}</i></span>
      <b class="wx2-temp">${round(parseFloat(a.temperature))}°</b>
      <span class="wx2-cond">${esc(state === "sunny" && dark ? label.replace("Sunny", "Clear") : label)}${a.humidity != null ? ` · ${round(+a.humidity)}%` : ""}${kmh != null ? ` · Wind ${round(kmh)} km/h` : ""}</span></div>`;
  });
  // Forecasts differ in length (Met.no's is 6 days), so show the days every city has.
  const count = Math.min(7, ...cities.map((c) => forecasts[c.weather]?.length || 7));
  const all = cities.flatMap((c) => (forecasts[c.weather] ?? []).slice(0, count));
  const lo = Math.min(...all.map((f) => f.templow ?? f.temperature));
  const hi = Math.max(...all.map((f) => f.temperature));
  const pos = (v) => ((v - lo) / Math.max(1, hi - lo)) * 100;
  const cols = cities.map((c) => {
    const a = st(c.weather)?.attributes ?? {};
    const days = (forecasts[c.weather] ?? []).slice(0, count);
    return `<div class="wx2-col"><span class="wx2-lbl">${esc(c.label)} · ${count} Days</span>${
      days
        .map((f, i) => {
          const [, flabel] = wx(f.condition);
          const l = f.templow ?? f.temperature;
          const fkind = pickScene(f.condition, {
            temp: f.temperature,
            wind: windKmh({ ...f, wind_speed_unit: a.wind_speed_unit }),
          });
          return `<div class="wx2-day"><b class="wx2-dn">${i === 0 ? "Today" : weekday(f.datetime, c.tz)}</b>${pxIcon(fkind)}<span class="wx2-c">${esc(flabel)}</span>
          <span class="wx2-pop">${f.precipitation_probability >= 20 ? `${round(f.precipitation_probability)}%` : ""}</span>
          <b class="wx2-lo">${round(l)}°</b><span class="wx2-bar"><i style="left:${pos(l)}%;right:${100 - pos(f.temperature)}%"></i></span><b class="wx2-hi">${round(f.temperature)}°</b></div>`;
        })
        .join("") || `<div class="empty">No Forecast Available</div>`
    }</div>`;
  });
  openModal(
    "Weather",
    `<div class="wx2"><div class="wx2-sky"><div class="wx2-art cw-sky"></div>${heads.join("")}</div><div class="wx2-days">${cols.join("")}</div></div>`,
    {
      size: "wide",
      onOpen: (body) => skySides && drawSky(body.querySelector(".wx2-art"), skySides, 0.5),
    },
  );
}
