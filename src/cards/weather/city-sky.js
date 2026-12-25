// The first card's sky: one landscape behind both cities, in time order. Each half follows its own
// city's light (day, golden hour, twilight, night) and weather (greyer when it's overcast), the two
// blending gradually across the card, through a band of twilight where one side is light and the
// other dark, and stars wherever it's dark. Along the bottom runs one line of land: a pale, distant
// mountain rising beside a gate or tower and hazy far hills (both fading into the sky's own colour),
// rolling ground with a few trees, sloping down to the harbour under a bridge or the Opera House, and
// each city's landmark in its own light, lit up after dark. The sky is painted smooth on a canvas;
// everything on it is drawn in 3px grid pixels, like the weather scenes.

import { cellPaths } from "../../lib/pixels.js";
import { landmark, LANDMARKS } from "./city-art.js";
import { pxParts } from "./pixel-weather.js";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, f) => a.map((v, j) => v + (b[j] - v) * f);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Each kind of sky from overhead to the horizon.
const SKIES = {
  day: [rgb("#8fc4ee"), rgb("#d6ecfb")],
  golden: [rgb("#9cb4e0"), rgb("#fbd5a4")],
  twilight: [rgb("#7c80b6"), rgb("#f4b993")],
  night: [rgb("#1f2852"), rgb("#4a5384")],
};

// Overcast skies, by day and by night: plain cloud, rain (a little heavier) and storms (darkest).
const GREY = {
  cloud: [[rgb("#a9b5c3"), rgb("#dfe4ea")], [rgb("#2a2f45"), rgb("#4b5068")], 0.55],
  rain: [[rgb("#8f9cac"), rgb("#c9d1da")], [rgb("#242838"), rgb("#3f4458")], 0.65],
  storm: [[rgb("#5f6a7d"), rgb("#98a1af")], [rgb("#1b1e2b"), rgb("#33374a")], 0.78],
};

const DARKNESS = { day: 0, golden: 0.2, twilight: 0.6, night: 1 };
export const isDarkPhase = (phase) => DARKNESS[phase] >= 0.6;
const overcast = (kind) =>
  kind !== "partlycloudy" && /cloudy|fog|rain|lightning|snow|hail/.test(kind);

const skyOf = (s) => {
  const base = SKIES[s.phase] ?? SKIES.day;
  if (!overcast(s.kind)) return base;
  const [day, night, k] =
    GREY[/lightning/.test(s.kind) ? "storm" : /rain|hail/.test(s.kind) ? "rain" : "cloud"];
  const g = isDarkPhase(s.phase) ? night : day;
  return base.map((c, i) => mix(c, g[i], k));
};

const at = (pair, v) => mix(pair[0], pair[1], v);

// The two skies blend across most of the card, so there's no band where one turns into the other.
// Where one side is light and the other dark, the middle passes through twilight, the way the sky does
// where night meets day: a band of it the full height of the sky, purple overhead and peach at the
// horizon (greyer when the skies either side are overcast).
const MEET = 0.5,
  BLEND = 0.34,
  DUSK = 0.22;

const across = (u) => smooth(MEET - BLEND, MEET + BLEND, u);

// The sky is smooth, so it's worked out on a small grid and the browser stretches it over the card.
const SKY_W = 64,
  SKY_H = 80;

function paint([l, r]) {
  const cv = Object.assign(document.createElement("canvas"), { width: SKY_W, height: SKY_H });
  const ctx = cv.getContext("2d"),
    img = ctx.createImageData(SKY_W, SKY_H);
  const sl = skyOf(l),
    sr = skyOf(r);
  const duskK = Math.abs(DARKNESS[l.phase] - DARKNESS[r.phase]) * 0.8;
  const grey = (overcast(l.kind) ? 0.5 : 0) + (overcast(r.kind) ? 0.5 : 0);
  const dusk = SKIES.twilight.map((c, i) => mix(c, mix(sl[i], sr[i], 0.5), 0.45 * grey));
  for (let y = 0; y < SKY_H; y++) {
    const v = Math.pow((y + 0.5) / SKY_H, 1.3);
    for (let x = 0; x < SKY_W; x++) {
      const u = (x + 0.5) / SKY_W;
      let c = mix(at(sl, v), at(sr, v), across(u));
      c = mix(c, at(dusk, v), Math.exp(-(((u - MEET) / DUSK) ** 2)) * duskK);
      img.data.set([...c.map(Math.round), 255], (y * SKY_W + x) * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// How dark the sky is at u (0 = left edge, 1 = right).
const darkAt = (u, [l, r]) =>
  DARKNESS[l.phase] + (DARKNESS[r.phase] - DARKNESS[l.phase]) * across(u);

// A seeded random number in [0, 1) for the i-th thing of a kind, so the scene is the same every redraw.
const rand = (i, k) => (((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1;

// Stars: more of them, and brighter, the darker it is (fewer through cloud), and none behind the text.
const STARS = Array.from({ length: 60 }, (_, i) => [rand(i, 1), rand(i, 2) * 0.7, rand(i, 3)]);

// They twinkle in six groups, each on its own beat.
const BEATS = 6;

const stars = (sides, W, H, top) => {
  const beats = Array.from({ length: BEATS }, () => []);
  STARS.forEach(([u, v, d], i) => {
    const side = sides[u < MEET ? 0 : 1];
    const dk = smooth(0.45, 1, darkAt(u, sides)) * (overcast(side.kind) ? 0.35 : 1);
    const y = Math.floor(10 + v * (H - 30));
    if (d <= dk * 0.75 && y >= top)
      beats[i % BEATS].push([
        Math.floor(u * W),
        y,
        `fill="#e8ecff" fill-opacity="${(0.4 + dk * 0.6).toFixed(1)}"`,
      ]);
  });
  return beats
    .map((cells, i) =>
      cells.length
        ? `<g class="sky-star" style="animation-delay:-${((i * 3.2) / BEATS).toFixed(2)}s">${cellPaths(cells)}</g>`
        : "",
    )
    .join("");
};

// Fog: wide soft banks drifting across the city's half of the sky, of different sizes, at uneven
// heights, each at its own pace; thickest toward the land.
function mist(right, W, H, top, dark) {
  const c = dark ? "#9aa3c4" : "#ffffff";
  let o = "";
  for (let i = 0, y = top + 4; y < H - 4; i++) {
    const w = Math.round(30 + rand(i, 7) * 34),
      h = 2 + Math.round(rand(i, 8) * 2);
    const x = right ? W - w - Math.round(rand(i, 9) * 14) + 6 : Math.round(rand(i, 9) * 14) - 6;
    const op = 0.5 + 0.4 * ((y - top) / (H - top)) + rand(i, 10) * 0.1;
    let band = "";
    for (let r = 0; r < h; r++) {
      const inset = Math.abs(r - (h - 1) / 2) * 3;
      // Each row fades out at both ends, in five steps, so the bank has soft edges.
      let cx = x + inset;
      const rw = w - inset * 2;
      [0.15, 0.2, 0.3, 0.2, 0.15].forEach((p, j) => {
        const sw = j === 4 ? x + inset + rw - cx : Math.round(rw * p);
        band += `<rect x="${cx}" y="${y + r}" width="${sw}" height="1" fill="${c}" fill-opacity="${(op * [0.3, 0.65, 1, 0.65, 0.3][j] * (r === 0 || r === h - 1 ? 0.6 : 1)).toFixed(3)}"/>`;
        cx += sw;
      });
    }
    o += `<g class="sky-fog" style="animation-duration:${(9 + rand(i, 11) * 8).toFixed(1)}s;animation-delay:-${(rand(i, 12) * 8).toFixed(1)}s">${band}</g>`;
    y += h + 3 + Math.round(rand(i, 13) * 6);
  }
  return o;
}

// When the UV is high (6 and up), the sun wears sunnies: dark lenses with a glint, a bridge and arms,
// bobbing with it. The sun's centre in each scene that shows one by day.
const SUN_AT = { sunny: [10, 22], hot: [10, 21], partlycloudy: [10, 22] };

function sunnies([cx, cy]) {
  const px = (x, y, w, c) =>
    `<rect x="${cx + x}" y="${cy + y}" width="${w}" height="1" fill="${c}"/>`;
  const lens = "#2b2520",
    glint = "#8a8fa8";
  return `<g class="px-bob">${px(-5, -2, 11, lens)}${px(-4, -1, 4, lens)}${px(1, -1, 4, lens)}${px(-3, 0, 2, lens)}${px(2, 0, 2, lens)}${px(-4, -1, 1, glint)}${px(1, -1, 1, glint)}</g>`;
}

// The scene's art for one side, kept below the text. Fog is drawn as wide banks of its own; the wind's
// teal speed lines and green leaves are softened into white streaks and muted leaves, so they sit in the sky.
function weatherArt(s, right, W, H, top) {
  if (s.kind === "fog") return mist(right, W, H, top, isDarkPhase(s.phase));
  let art = pxParts(s.kind).art;
  if (s.uv >= 6 && SUN_AT[s.kind] && !isDarkPhase(s.phase)) art += sunnies(SUN_AT[s.kind]);
  if (/^windy/.test(s.kind))
    art = art
      .replace(
        /fill="(#4fa996|#74c0ae|#9fd6c9|#7a8fa0|#93a6b6|#aebfcc)"/g,
        (_, c) =>
          `fill="#ffffff" fill-opacity="${c === "#4fa996" || c === "#7a8fa0" ? 0.85 : 0.6}"`,
      )
      .replace(
        /fill="(#86c25a|#5f9a38)"/g,
        (_, c) => `fill="${c === "#86c25a" ? "#b9b98a" : "#8f8f66"}"`,
      );
  return `<g class="sky-art" transform="translate(${right ? W - 33 : 10} ${Math.max(H - 70, top)})">${art}</g>`;
}

// Landmarks that stand on the water, and those that stand on the hills.
const WATER = new Set(["bridge", "opera"]);

const HILLS = new Set(["gate", "tower"]);
const SHORE = 42; // grid pixels of harbour from the water side's edge

// The land, as { ground, water, ripples }. Ground and water are lists of [x, y, width, height, colour, opacity] (see
// blocks); the water is drawn over the landmarks, so it runs under the bridge. The ripples move, so they're SVG.
function land(sides, W, H) {
  const ground = [],
    w = [];
  const tone = (day, night, x) => mix(rgb(day), rgb(night), darkAt(x / W, sides)).map(Math.round);
  const px = (x, y, h, c, list = ground) => list.push([x, y, 1, h, `rgb(${c})`]);
  // The sky's own colour at the horizon: the far land fades into it, as distant hills do in haze.
  const horizon = (x) => mix(skyOf(sides[0])[1], skyOf(sides[1])[1], across(x / W));
  const hazy = (day, night, x, k) => mix(horizon(x), tone(day, night, x), k).map(Math.round);
  // A far ridge: its top row is every other pixel, so it rises out of the sky softly rather than as a hard line.
  const ridge = (x, top, c) => {
    if (x % 2 === 0) px(x, top, 1, c);
    px(x, top + 1, H - top - 1, c);
  };
  const [l, r] = sides.map((s) => s.landmark);
  // The mountain stands back and to the inside of the gate or tower, its shoulder sloping down behind it,
  // so the landmark is seen against the slope rather than under the peak.
  const peak = HILLS.has(l) ? 46 : HILLS.has(r) ? W - 46 : null,
    shoulder = peak == null ? 0 : peak + (HILLS.has(l) ? -20 : 20);
  const water = WATER.has(r)
    ? (x) => x >= W - SHORE
    : WATER.has(l)
      ? (x) => x < SHORE
      : () => false;
  const toShore = (x) => (WATER.has(r) ? W - SHORE - x : WATER.has(l) ? x - SHORE + 1 : 99); // distance to the water's edge
  const near = (x) =>
    Math.max(
      2,
      Math.round(4.5 + 1.4 * Math.sin(x / 6 + 1) + 0.7 * Math.sin(x / 2.6)) -
        Math.max(0, 5 - toShore(x)),
    );
  for (let x = 0; x < W; x++) {
    if (peak != null) {
      const m = Math.round(
        22 * Math.exp(-(((x - peak) / 19) ** 2)) +
          9 * Math.exp(-(((x - shoulder) / 15) ** 2)) +
          Math.sin(x / 3.1),
      );
      if (m > 6) ridge(x, H - m - 3, hazy("#a2bfb9", "#3a4373", x, 0.42));
    }
    const far = Math.round(4 + 4 * Math.exp(-(((x - W / 2) / 12) ** 2)) + 1.2 * Math.sin(x / 4.6));
    ridge(x, H - far - 3, hazy("#93b3a1", "#2e3764", x, 0.68));
    if (!water(x)) {
      const n = near(x);
      px(x, H - n, n, tone("#7f9f7a", "#1b2244", x));
      px(x, H - n, 1, tone("#a0bd8e", "#283160", x));
      if ((x * 13) % 7 === 0) px(x, H - n + 2, 1, tone("#6f8f6b", "#161c3a", x));
      // A strip of sandstone where the land meets the water.
      if (toShore(x) <= 2) px(x, H - 2, 2, tone("#d9c9a2", "#3d3c55", x));
    }
  }
  // The harbour: a pale band where it mirrors the sky at the horizon, deepening toward the front, with
  // ripples of light drifting across it, the bridge's pylons reflected under them, and after dark the
  // bridge's lights reflected as warm streaks.
  const bx = r === "bridge" ? W - 39 : l === "bridge" ? 3 : null;
  const pylons = bx == null ? [] : [bx + 1, bx + 31];
  const ripples = [];
  for (let x = 0; x < W; x++) {
    if (!water(x)) continue;
    px(x, H - 3, 1, mix(horizon(x), tone("#9fcbe9", "#3b467a", x), 0.55).map(Math.round), w);
    px(x, H - 2, 1, tone("#86b7dc", "#2a335f", x), w);
    px(x, H - 1, 1, tone("#71a6d0", "#222a52", x), w);
    if (pylons.some((p) => x >= p && x < p + 4)) px(x, H - 2, 2, tone("#a9b9bf", "#39405e", x), w);
    for (const y of [H - 2, H - 1])
      if ((x * 7 + y * 3) % 11 === 0)
        ripples.push(
          ...[x, x + 1].map((rx) => [rx, y, `fill="rgb(${tone("#cfe7f6", "#56649c", x)})"`]),
        );
    const dk = darkAt(x / W, sides);
    if (bx != null && dk >= 0.6 && x >= bx && x < bx + 36 && x % 3 === 0)
      w.push([x, H - 3 + (x % 2), 1, 2 - (x % 2), "#ffd88a", 0.35 + 0.35 * dk]);
  }
  // A few trees in the middle, between the landmarks.
  for (const f of [0.35, 0.4, 0.44, 0.53, 0.58]) {
    const x = Math.round(f * W);
    if (water(x)) continue;
    const y = H - near(x),
      leaf = tone("#5d8664", "#141a36", x),
      trunk = tone("#7a6650", "#141a36", x);
    px(x, y - 1, 1, trunk);
    ground.push([x - 1, y - 4, 3, 3, `rgb(${leaf})`], [x, y - 5, 1, 1, `rgb(${leaf})`]);
  }
  return {
    ground,
    water: w,
    ripples: ripples.length ? `<g class="px-drift">${cellPaths(ripples)}</g>` : "",
  };
}

// Blocks of colour on a canvas of W × H grid pixels, stretched crisply over the card (.sky-blocks).
function blocks(list, W, H) {
  const cv = Object.assign(document.createElement("canvas"), {
      className: "sky-blocks",
      width: W,
      height: H,
    }),
    ctx = cv.getContext("2d");
  list.forEach(([x, y, w, h, colour, opacity = 1]) => {
    ctx.globalAlpha = opacity;
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  });
  return cv;
}

// After dark, the landmarks light up: Gwanghwamun floodlit warm, its gateways and upper pavilion
// glowing; the Harbour Bridge with a string of lights along its arch and its deck. Coordinates are in
// the sprite's own grid.
const LIGHTS = {
  gate: {
    glow: [17, 11, 24, 13],
    warm: [
      [15, 13, 4, 4],
      [16, 12, 2, 1],
      [8, 14, 3, 3],
      [9, 13, 1, 1],
      [23, 14, 3, 3],
      [24, 13, 1, 1],
    ],
    soft: [
      [11, 5, 3, 2],
      [15, 5, 4, 2],
      [20, 5, 3, 2],
    ],
    wash: [3, 11, 28, 6],
  },
  bridge: {
    glow: [18, 8, 22, 9],
    // Along the top of the arch (the same curve as the sprite), and every other pixel of the deck.
    warm: Array.from({ length: 9 }, (_, i) => {
      const x = 6 + i * 3,
        u = ((x - 5) / 25) * 2 - 1;
      return [x, Math.round(1 + 7 * u * u), 1, 1];
    }),
    soft: Array.from({ length: 18 }, (_, i) => [i * 2, 9, 1, 1]),
  },
};

const lights = (name, k) => {
  const L = LIGHTS[name];
  if (!L) return ["", ""];
  const [gx, gy, rx, ry] = L.glow;
  const glow = `<ellipse cx="${gx}" cy="${gy}" rx="${rx}" ry="${ry}" fill="url(#sky-glow)" opacity="${k}"/>`;
  const rects = (list, c, op) =>
    list
      .map(
        ([x, y, w, h]) =>
          `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity="${(op * k).toFixed(2)}"/>`,
      )
      .join("");
  const wash = L.wash ? rects([L.wash], "#ffb45e", 0.22) : "";
  return [
    glow,
    wash +
      rects(L.soft, "#ffe1a0", 0.8) +
      `<g class="sky-lights">${rects(L.warm, "#fff0c4", 1)}</g>`,
  ];
};

// Each city's landmark on the horizon, in its own light, as [landmark, its lights after dark].
function mark(s, right, W, H) {
  const g = LANDMARKS[s.landmark];
  if (!g) return ["", ""];
  const w = g[0].length,
    h = g.length,
    up = HILLS.has(s.landmark) ? 3 : 0;
  const x = right ? W - w - 3 : 3,
    y = H - h - up;
  const shade = isDarkPhase(s.phase) ? (s.phase === "night" ? "night" : "twilight") : "day";
  const [glow, lit] = shade === "day" ? ["", ""] : lights(s.landmark, shade === "night" ? 1 : 0.6);
  const sprite = landmark(s.landmark, 1, `sky-lm ${shade}`).replace(
    "<svg ",
    `<svg x="${x}" y="${y}" `,
  );
  return [
    `<g transform="translate(${x} ${y})">${glow}</g>${sprite}`,
    lit && `<g transform="translate(${x} ${y})">${lit}</g>`,
  ];
}

// Draws the sky into el for two sides, [left, right]: { kind (the pixel weather scene), phase, landmark,
// uv (optional: from 6 up, the sun wears sunnies) }.
// clear is how far down the sky (0 to 1) the text reaches: the weather art and stars stay below it.
export function drawSky(el, sides, clear = 0) {
  const CW = el.clientWidth,
    CH = el.clientHeight;
  if (!CW || !CH) return;
  const W = Math.round(CW / 3),
    H = Math.round(CH / 3),
    top = Math.ceil(clear * H) + 1;
  // Rain, hail, snow and storms fall in front of the land; the sun, moon and clear-sky clouds are far
  // behind it.
  const falls = (s) => /rain|hail|snow|lightning/.test(s.kind);
  const art = (front) =>
    sides.map((s, i) => (falls(s) === front ? weatherArt(s, i === 1, W, H, top) : "")).join("");
  const { ground, water, ripples } = land(sides, W, H),
    marks = sides.map((s, i) => mark(s, i === 1, W, H));
  const defs = `<defs><radialGradient id="sky-glow"><stop offset="0" stop-color="#ffc979" stop-opacity="0.55"/><stop offset="1" stop-color="#ffc979" stop-opacity="0"/></radialGradient></defs>`;
  const svg = (body, cls = "") => {
    if (!body) return null;
    const box = document.createElement("div");
    box.innerHTML = `<svg class="${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
    return box.firstChild;
  };
  // Back to front, a layer each, so the ones that move (.moves) are redrawn without the rest.
  el.replaceChildren(
    ...[
      paint(sides),
      svg(stars(sides, W, H, top) + art(false), "moves"),
      blocks(ground, W, H),
      svg(art(true), "moves"),
      svg(defs + marks.map(([landmark]) => landmark).join("")),
      blocks(water, W, H),
      svg(ripples + marks.map(([, lit]) => lit).join(""), "moves"),
    ].filter(Boolean),
  );
  // Lift each scene's art until the top of what it draws (the sun's rays, a cloud) sits just under the text.
  el.querySelectorAll(".sky-art").forEach((g) => {
    const [x, y] = g
        .getAttribute("transform")
        .match(/[-\d.]+/g)
        .map(Number),
      b = g.getBBox();
    if (b.height)
      g.setAttribute("transform", `translate(${x} ${Math.min(y, top + 1 - Math.round(b.y))})`);
  });
}
