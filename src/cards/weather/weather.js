// The weather card: a flip clock, the weather now and a pixel sky for each city.

import { st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, esc, setHTML } from "../../lib/dom.js";
import { round, utcOffset } from "../../lib/format.js";
import { drawSky, isDarkPhase } from "./city-sky.js";
import { forecasts, sceneNow, skyPhase, windKmh, wxView } from "./conditions.js";
import { flipCard, setFlip } from "./flip-clock.js";

const DEG = `<i class="deg"></i>`;

// UV levels: the highest UV each covers, its word, and its colour on a light sky and on a dark one.
const UV_LEVELS = [
  [3, "LOW", "#3f9a43", "#7fd483"],
  [6, "MOD", "#b58a10", "#f2c14e"],
  [8, "HIGH", "#e0702a", "#ffa066"],
  [11, "V.HIGH", "#d63a26", "#ff7a66"],
  [Infinity, "EXTREME", "#8e44ad", "#c99ae0"],
];

const SUN_ICON = `<svg class="ic9" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h1v1H4zM0 4h1v1H0zM8 4h1v1H8zM4 8h1v1H4zM1 1h1v1H1zM7 1h1v1H7zM1 7h1v1H1zM7 7h1v1H7zM3 2h3v1h1v3H6v1H3V6H2V3h1z" fill="currentColor"/></svg>`;
const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

// Home Assistant gives the bearing the wind comes from, in degrees (or sometimes as a compass point).
const windBearing = (b) =>
  Number.isFinite(parseFloat(b))
    ? parseFloat(b)
    : COMPASS.includes(b)
      ? COMPASS.indexOf(b) * 45
      : null;

const windArrow = (b) =>
  `<svg class="ic9" viewBox="0 0 9 9" shape-rendering="crispEdges" style="transform: rotate(${b + 180}deg)" aria-hidden="true"><path d="M4 0h1v1h1v1h1v1h1v1H5v5H4V4H1V3h1V2h1V1h1z" fill="currentColor"/></svg>`;
const DROP = `<svg class="drop" viewBox="0 0 5 7" shape-rendering="crispEdges" aria-label="Humidity"><path d="M2 0h1v1h1v2h1v3H4v1H1V6H0V3h1V1h1z" fill="currentColor"/></svg>`;
export let skySides = null;

// The first card: the cities side by side in time order, like a clock turning clockwise (the earlier
// one on the left), each a cream flip clock with the city printed on its case (a push button on top,
// orange for home) and its own date under the cards, then the weather in two groups: the condition and
// temperature, then high, low and humidity, UV and wind; behind them one sky and one landscape, each half in its own city's light and
// weather (city-sky.js). Built once; the text is updated in place and the sky redrawn only when a
// city's scene or light changes.
export function renderToday() {
  const now = new Date();
  const root = $("#cities");
  const order = C.cities
    .map((_, i) => i)
    .sort((a, b) => utcOffset(C.cities[a].tz, now) - utcOffset(C.cities[b].tz, now));
  if (root.dataset.order !== order.join()) {
    root.dataset.order = order.join();
    root.innerHTML =
      `<div class="cw-sky"></div>` +
      order
        .map((i) => {
          const c = C.cities[i],
            ko = c.dateStyle === "ko-full";
          return `<button class="cw-col tap${i === 0 ? " home" : ""}" data-c="${i}">
            <span class="cw-clock"><i class="cw-btn"></i><b class="cw-name">${esc(c.label)}</b>
              <span class="cw-cards">${flipCard("cw-fc", `<i class="cw-notch"></i><i class="cw-ap"></i>`)}${flipCard("cw-fc", `<i class="cw-notch"></i>`)}</span>
              <span class="cw-cdate${ko ? " ko" : ""}"><span></span><span></span></span></span>
            <span class="cw-wx"><span class="cw-head"><span class="cw-cond"></span><b class="cw-t"></b></span>
              <span class="cw-facts"><span class="cw-line"></span><span class="cw-line cw-uv"></span><span class="cw-line cw-wind"></span></span></span>
          </button>`;
        })
        .join("");
    delete root.dataset.sky;
  }
  const sides = order.map((i, k) => {
    const c = C.cities[i],
      col = root.children[k + 1];
    const w = st(c.weather),
      a = w?.attributes ?? {},
      today = forecasts[c.weather]?.[0];
    const ko = c.dateStyle === "ko-full";
    const part = (locale, opts) => now.toLocaleString(locale, { timeZone: c.tz, ...opts });
    // The time on the clock's two cards, with am or pm in the corner of the hour.
    const [h, m] = part("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).split(
      /[:\s]/,
    );
    const [hourCard, minCard] = col.querySelectorAll(".flip.cw-fc");
    setHTML(
      hourCard.querySelector(".cw-ap"),
      /pm/i.test(part("en-US", { hour: "numeric", hour12: true })) ? "pm" : "am",
    );
    setFlip(hourCard, h);
    setFlip(minCard, m);
    // The city's own date printed along the case under the cards, in its own language: the weekday at
    // the left and the date at the right (화 … 11월 3일, or TUE … 3 NOV).
    const [wd, dd] = col.querySelectorAll(".cw-cdate > span");
    setHTML(
      wd,
      esc(
        ko
          ? part("ko-KR", { weekday: "short" })
          : part("en-AU", { weekday: "short" }).toUpperCase(),
      ),
    );
    setHTML(
      dd,
      esc(
        ko
          ? `${part("ko-KR", { month: "long" })} ${part("en-AU", { day: "numeric" })}일`
          : `${part("en-AU", { day: "numeric" })} ${part("en-AU", { month: "short" }).toUpperCase()}`,
      ),
    );
    // The weather, departure-board style: the condition, the temperature, then high, low and humidity.
    const view = wxView(c, w),
      kind = sceneNow(c, { ...w, state: view.state }, now),
      phase = skyPhase(c, now),
      dark = isDarkPhase(phase);
    const label = view.label,
      n = (v) => (Number.isFinite(parseFloat(v)) ? round(parseFloat(v)) : "–");
    setHTML(
      col.querySelector(".cw-cond"),
      esc(view.state === "sunny" && dark ? label.replace("Sunny", "Clear") : label),
    );
    setHTML(col.querySelector(".cw-t"), `${n(a.temperature)}${DEG}`);
    const [figs, uvEl, windEl] = col.querySelectorAll(".cw-line");
    setHTML(
      figs,
      `<em class="hi">H ${n(today?.temperature)}°</em><em class="lo">L ${n(today?.templow)}°</em><em class="h">${DROP}${n(a.humidity)}%</em>`,
    );
    // UV with its level in words and colour; the wind with an arrow pointing where it blows. Each line
    // is left out when the weather entity doesn't report it.
    const uv = parseFloat(a.uv_index),
      uvl = Number.isFinite(uv) && UV_LEVELS.find(([max]) => uv < max);
    setHTML(
      uvEl,
      uvl
        ? `<em style="--uvc:${uvl[2]};--uvd:${uvl[3]}">${SUN_ICON}UV ${round(uv)} · ${uvl[1]}</em>`
        : "",
    );
    const kmh = windKmh(a),
      bearing = windBearing(a.wind_bearing);
    setHTML(
      windEl,
      kmh == null
        ? ""
        : `<em>${bearing == null ? "" : windArrow(bearing)}Wind ${round(kmh)} km/h${bearing == null ? "" : ` ${COMPASS[Math.round(bearing / 45) % 8]}`}</em>`,
    );
    col.classList.toggle("dark", dark);
    col.title = label;
    return { kind, phase, landmark: c.landmark, uv: parseFloat(a.uv_index) || 0 };
  });
  // The sky's art stays below the weather text: how far down the sky (0 to 1) the text reaches.
  const sky = root.firstElementChild,
    r = sky.getBoundingClientRect();
  const clear = r.height
    ? Math.max(
        ...[...root.querySelectorAll(".cw-wx")].map(
          (e) => (e.getBoundingClientRect().bottom - r.top) / r.height,
        ),
      ).toFixed(2)
    : 0;
  const key = `${JSON.stringify(sides)}|${sky.clientWidth}x${sky.clientHeight}|${clear}`;
  skySides = sides; // the weather popup paints the same sky, bigger
  if (root.dataset.sky !== key) {
    root.dataset.sky = key;
    drawSky(sky, sides, +clear);
  }
}
