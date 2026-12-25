// Animated pixel-art weather for the clock tiles' weather stub.
// Each scene is a dithered pixel sky, light in the top right behind
// the temperature, with the weather drawn on the left and middle, kept clear of the temperature
// (top right) and today's high/low (bottom right).
//
// The art is laid out on a 30×50 grid; the SVG is 30 grid pixels wide and as tall as the stub
// needs so every pixel stays square. Shapes are rows of letters, one colour per letter (dots are
// empty). The animations are CSS classes (.px-*) in weather.css.

import { cellPaths, pixelPaths } from "../../lib/pixels.js";

const PAL = {
  // sun, moon and stars
  Y: "#ffd866",
  H: "#fff0b0",
  M: "#ffe08a",
  N: "#f2cd6e",
  s: "#fff4c2",
  R: "#ffcf4d",
  r: "#ffcf4d",
  O: "#ffb43c",
  // day clouds: front, front underside, back, back underside, and the grey (dark) versions
  W: "#ffffff",
  V: "#eef3f8",
  D: "#e4ebf2",
  d: "#d8e1ea",
  g: "#d7dde5",
  v: "#ccd3dc",
  q: "#c4ccd6",
  Q: "#b9c2cd",
  // storm clouds and bolts (yellow with a white-hot core)
  c: "#7d8696",
  C: "#6d7686",
  j: "#5d6676",
  J: "#515a6a",
  z: "#ffd23f",
  a: "#ffffff",
  // night clouds
  k: "#aab4d6",
  K: "#949fc4",
  x: "#7c88b3",
  X: "#6f7aa6",
  // rain, snow, hail and the snowflake
  b: "#8cc4f2",
  B: "#5ea8e8",
  F: "#cfe3f5",
  i: "#ffffff",
  I: "#c9d8e6",
  o: "#b6d5ee",
  // wind lines in teal, and in slate for grey skies; leaves; heat haze
  n: "#4fa996",
  p: "#74c0ae",
  u: "#9fd6c9",
  t: "#7a8fa0",
  T: "#93a6b6",
  l: "#aebfcc",
  E: "#86c25a",
  e: "#5f9a38",
  h: "#fff6dc",
};

const CLOUD = [
  "....WWWW......",
  "....WWWW.WWW..",
  "..WWWWWWWWWW..",
  "..WWWWWWWWWWWW",
  "WWWWWWWWWWWWWW",
  "WWWWWWWWWWWWWW",
  "VVVVVVVVVVVVVV",
];
const TINY = ["..WW.", "WWWWW", "VVVVV"];
const MID = ["..WW...", "..WWWW.", "WWWWWWW", "VVVVVVV"];
const MOON = ["..MMMM", ".MMN..", "MMN...", "MMN...", "MMN...", "MMN...", ".MMN..", "..MMMM"];
const STARS = { dot: ["s"], plus: [".s.", "sss", ".s."], diamond: [".s.", "sHs", ".s."] };

// Wind: speed lines, darker in the middle; the second set ends in one round curl.
const SPEED = [
  "uuuuuuu..uuu...",
  "...............",
  "..nnnnnnnnnnn..",
  "...............",
  "nnn..nnnnnnn...",
  "...............",
  ".....uuuuuu....",
];

const SPEED_CURL = [...SPEED.slice(0, 6), "..........pp...", ".........p..p..", ".....pppppp.p.."];
const LEAF = ["EE.", "eEE", ".e."];
const LEAF2 = [".EE", "EEe", ".e."];
const BOLT = ["...zz", "..za.", ".za..", "zzzz.", "..za.", ".za..", ".z...", "z...."];
const FLAKE = [".F.", "FiF", ".F."];
const BIG_FLAKE = ["F.i.F", ".FiF.", "iiiii", ".FiF.", "F.i.F"];
const SNOWFLAKE = ["...o...", ".o.o.o.", "..oio..", "ooiiioo", "..oio..", ".o.o.o.", "...o..."];
const HAIL = ["iI", "II"];
const HEAT_A = ["h.", ".h", ".h", "h.", "h.", ".h"];
const HEAT_B = [".h", "h.", "h.", ".h", ".h", "h."];
const recolour = (map) => (rows) => rows.map((r) => r.replace(/./g, (ch) => map[ch] ?? ch));
const grey = recolour({ W: "g", V: "v" });
const slate = recolour({ n: "t", p: "T", u: "l" });
const backOf = (dark) => recolour(dark ? { W: "q", V: "Q" } : { W: "D", V: "d" });
const stormOf = (back) => recolour(back ? { W: "j", V: "J" } : { W: "c", V: "C" });
const nightOf = (back) => recolour(back ? { W: "x", V: "X" } : { W: "k", V: "K" });

function g(rows, x, y, cls = "", style = "", k = 1) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="${cls}" style="${style}">${pixelPaths(rows, PAL)}</g></g>`;
}

const delay = (i, step, period) => `animation-delay:${-((i * step) % period).toFixed(2)}s`;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a, b, f) => toHex(hex(a).map((v, j) => v + (hex(b)[j] - v) * f));

// ---------- Sky ----------
// Light in the top right, deepening toward the bottom left. The six key colours are blended into
// 18 shades, and neighbouring shades are mixed with a 4×4 ordered dither so there are no bands.
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function sky(stops, h, w = 30) {
  const n = 18;
  const cols = Array.from({ length: n }, (_, i) => {
    const p = (i / (n - 1)) * (stops.length - 1),
      a = Math.floor(p),
      b = Math.min(stops.length - 1, a + 1);
    return mix(stops[a], stops[b], p - a);
  });
  const max = w + 4 + 0.9 * (h + 4);
  const cells = [];
  for (let y = -2; y < h + 2; y++)
    for (let x = -2; x < w + 2; x++) {
      const t = ((w + 2 - x + 0.9 * (y + 2)) / max) * (n - 1);
      const b = Math.min(n - 1, Math.floor(t));
      const c =
        t - b > (BAYER[(y + 8) & 3][(x + 8) & 3] + 0.5) / 16
          ? cols[Math.min(n - 1, b + 1)]
          : cols[b];
      cells.push([x, y, `fill="${c}"`]);
    }
  return cellPaths(cells);
}

// ---------- Sun ----------
// A round disc with eight long rays and eight short staircase rays between them, glowing in turns,
// and a sparkle dot past each short ray. Every pixel sits on one grid around a single centre pixel
// and each offset is mirrored, so the rays are exactly centred. k scales the radii.
const LOOK = {
  normal: {
    body: "#ffd866",
    hi: "#fff0b0",
    ray: "#ffcf4d",
    long: 9.6,
    short: 7.2,
    spark: "#ffe39a",
  },
  // 30° and over: longer orange rays fading out from the disc, and a wide warm glow that pulses.
  hot: {
    body: "#ffd84a",
    hi: "#fff6c8",
    ray: "#ffb43c",
    long: 11,
    short: 9.5,
    spark: "#fffbe0",
    glow: "#ffe36a",
    fade: true,
  },
  // Golden hour: a brighter sun whose rays turn a paler gold toward the bottom.
  sunset: {
    body: "#ffe08a",
    hi: "#fff7dc",
    ray: "#ffc35a",
    rayLow: "#ffe6a0",
    long: 9.6,
    short: 7.2,
    spark: "#fff0d6",
  },
};

// Twilight: the same sun with softer, more faded rays as the light goes.
LOOK.twilight = { ...LOOK.sunset, fade: true, rayOp: 0.7 };

const mir = (v) => Math.sign(v) * Math.round(Math.abs(v));

function sunAt(cx, cy, k, L = LOOK.normal) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const seen = new Set();
  // Puts a pixel in a list of cells (see cellPaths), unless something is already there.
  const dot = (list, dx, dy, c, op = 1) => {
    const key = dx + "," + dy;
    if (seen.has(key)) return;
    seen.add(key);
    list.push([cx + dx, cy + dy, `fill="${c}"${op < 1 ? ` fill-opacity="${op}"` : ""}`]);
  };
  // Ray pixel t of m: with fade, it blends from the disc colour to the ray colour and becomes
  // see-through toward the tip; rayLow shades rays lower down toward a paler colour.
  const ray = (t, m, dy) => {
    let c = L.fade ? mix(L.body, L.ray, Math.min(1, (t + 1) / m)) : L.ray;
    if (L.rayLow) c = mix(c, L.rayLow, Math.max(0, Math.min(1, (dy / (L.long * k) + 1) / 2)));
    const op = (L.fade ? 1 - (0.7 * t) / Math.max(1, m - 1) : 1) * (L.rayOp ?? 1);
    return [c, +op.toFixed(2)];
  };
  const cr = 4.5 * k,
    R = Math.ceil(cr),
    h = Math.round(cr * 0.5);
  const core = [],
    long = [],
    short = [],
    glow = [];
  let sparks = "";
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > cr * cr) continue;
      const hi =
        (dx === -h && dy === -h) || (dx === 1 - h && dy === -h) || (dx === -h && dy === 1 - h);
      dot(core, dx, dy, hi ? L.hi : L.body);
    }
  const rs = [];
  for (let r = 5.6 * k; r <= L.long * k + 0.01; r += 1) rs.push(r);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rs.forEach((r, t) => {
      const y = mir(r * Math.sin(a));
      const [c, op] = ray(t, rs.length, y);
      dot(long, mir(r * Math.cos(a)), y, c, op);
    });
  }
  // Short rays: a little staircase pointing outward (two across, one down), mirrored into all eight gaps.
  const x0 = Math.ceil(5.6 * k * Math.cos(Math.PI / 8)),
    y0 = Math.round(x0 * Math.tan(Math.PI / 8));
  const n = Math.max(4, Math.floor((L.short - 5.6) * k) + 1);
  const step = (t) => [x0 + t, y0 + Math.floor(t / 2)];
  const turns = ([x, y]) => [
    [x, y],
    [y, x],
    [-y, x],
    [-x, y],
    [-x, -y],
    [-y, -x],
    [y, -x],
    [x, -y],
  ];
  for (let t = 0; t < n; t++)
    turns(step(t)).forEach(([x, y]) => {
      const [c, op] = ray(t, n, y);
      dot(short, x, y, c, op);
    });
  turns(step(n + 1)).forEach(([x, y], i) => {
    const spark = [];
    dot(spark, x, y, L.spark);
    if (spark.length)
      sparks += `<g class="px-tw" style="animation-duration:${3 + (i % 3) * 0.5}s;${delay(i, 0.6, 3)};--o:.9">${cellPaths(spark)}</g>`;
  });
  if (L.glow) {
    // Solid pixels whose opacity fades in four steps, reaching past the ray tips.
    const g2 = 11.6 * k,
      G = Math.ceil(g2);
    for (let dy = -G; dy <= G; dy++)
      for (let dx = -G; dx <= G; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= cr || d > g2) continue;
        const f = (d - cr) / (g2 - cr);
        glow.push([
          cx + dx,
          cy + dy,
          `fill="${L.glow}" fill-opacity="${f < 0.25 ? 0.55 : f < 0.5 ? 0.4 : f < 0.75 ? 0.25 : 0.12}"`,
        ]);
      }
  }
  return `<g class="px-bob">${glow.length ? `<g class="px-glow">${cellPaths(glow)}</g>` : ""}<g class="px-ra">${cellPaths(long)}</g><g class="px-rb">${cellPaths(short)}</g>${sparks}${cellPaths(core)}</g>`;
}

const sun = (x, y, k, L) => sunAt(x + 8.5 * k, y + 8.5 * k, k, L);

// A little left of centre across the stub, middle at height cy; dx nudges it further left.
const sunMid = (cy, k, L, dx = 0) => sun((30 - 17 * k) / 2 - 3 + dx, cy - 8.5 * k, k, L);

// ---------- Clouds, falling things, wind ----------
// A cloud group, moving as one: a dimmer medium cloud behind the bright blocky cloud.
const group = (x, y, k, dark = false, d = 0) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g class="px-drift" style="animation-delay:${d}s">${g(backOf(dark)(MID), -5, -1)}${g(dark ? grey(CLOUD) : CLOUD, 0, 0)}</g></g>`;

const nightGroup = (x, y, k, d) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g class="px-drift" style="animation-delay:${d}s">${g(nightOf(true)(MID), -5, -1)}${g(nightOf(false)(CLOUD), 0, 0)}</g></g>`;

// A small cloud on its own, drifting at its own pace. Back ones are dimmer.
const puff = (x, y, k, { dark = false, back = false, night = false, d = 0 } = {}) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g class="px-drift" style="animation-duration:${6 + (Math.abs(d) % 3)}s;animation-delay:${d}s">${g(night ? nightOf(back)(TINY) : back ? backOf(dark)(TINY) : dark ? grey(TINY) : TINY, 0, 0)}</g></g>`;

const cloudTop = (dark) => puff(1, 8, 1, { dark, back: true, d: -2 }) + group(5, 15, 1.3, dark);

// The same cloud cover at night, in the soft blue-grey night clouds.
const nightTop = () =>
  puff(1, 8, 1, { night: true, back: true, d: -2 }) + nightGroup(5, 15, 1.3, 0);

// Wind lines for dark skies: light greys, brightest in the middle.
const nightWind = recolour({ n: "l", p: "T", u: "T" });

// n things falling from under the cloud, spread across width w, fading toward the bottom.
// Rain as thin slanted streaks, like the storm's but calmer: fewer, paler, shorter and slower.
function streaks(n, x0, y0, c = "#6aa4da") {
  let o = "";
  for (let i = 0; i < n; i++) {
    const len = [4, 3, 4, 3, 4, 3, 4][i % 7],
      x = x0 + i * 2.4,
      y = y0 + (i % 3) * 1.5;
    o += `<g class="px-pour" style="animation-duration:1.3s;animation-delay:${-((i * 0.41) % 1.3).toFixed(2)}s;--o:${[1, 0.65, 0.85, 0.6, 0.95, 0.7, 0.8][i % 7]}"><line x1="${x.toFixed(1)}" y1="${y}" x2="${(x - len * 0.3).toFixed(2)}" y2="${y + len}" stroke="${c}" stroke-width="0.8" stroke-linecap="round" shape-rendering="geometricPrecision"/></g>`;
  }
  return o;
}

function fall(shape, n, x0, w, y, dur, cls = "px-fall") {
  let o = "";
  for (let i = 0; i < n; i++) {
    const rows = Array.isArray(shape[0]) ? shape[i % shape.length] : shape;
    o += g(
      rows,
      x0 + ((i * 5) % w),
      y + (i % 2) * 3,
      cls,
      `animation-duration:${dur}s;${delay(i, dur / n, dur)};--o:${[1, 0.6, 0.85, 0.45, 0.75][i % 5]}`,
    );
  }
  return o;
}

const windy = () =>
  g(SPEED, 6, 12, "px-gust", "animation-delay:-0.8s;--o:.55") +
  g(SPEED_CURL, 1, 20, "px-gust", "--o:1", 1.2) +
  group(6, 32, 1.05) +
  puff(0, 45, 1, { back: true, d: -4 }) +
  g(LEAF, 0, 21, "px-leaf", "", 1.2) +
  g(LEAF2, 0, 31, "px-leaf", "animation-delay:-2.6s", 1.2);

// Heat haze: pale wavy lines standing upright in the bottom left, rising and fading in turn.
const heat = () =>
  [0, 1, 2]
    .map(
      (i) =>
        `<g class="px-rise" style="animation-delay:${(-i * 1.1).toFixed(1)}s">${g(i % 2 ? HEAT_B : HEAT_A, i * 3, 39 + (i % 2) * 2)}</g>`,
    )
    .join("");

// Night stars around the moon, clear of the numbers; each twinkles on its own beat. `only` picks
// some of them and `dim` fades them (cloudy nights show them through thin cloud).
const NIGHT_STARS = [
  ["diamond", 2, 6],
  ["plus", 5, 1],
  ["dot", 8, 13],
  ["dot", 22, 15],
  ["diamond", 23, 23],
  ["dot", 3, 21],
  ["plus", 2, 28],
  ["dot", 26, 33],
  ["plus", 1, 34],
  ["dot", 10, 37],
  ["plus", 15, 36],
  ["dot", 4, 44],
];

const nightStars = (only, dim = 1) =>
  NIGHT_STARS.filter((_, i) => !only || only.includes(i))
    .map(([s, x, y], i) =>
      g(
        STARS[s],
        x,
        y,
        "px-tw",
        `animation-duration:${3 + (i % 4) * 0.6}s;${delay(i, 0.71, 4)};--o:${+([1, 0.55, 0.8, 0.4, 0.7, 0.9, 0.5][i % 7] * dim).toFixed(2)}`,
      ),
    )
    .join("");

// Fog: soft bands drifting side to side, each [x, y, width, opacity, delay]. A band is five rows
// deep, thickest in the middle, and every row fades out toward both ends.
function fogRow(x, y, w, o, c) {
  let out = "",
    cx = x;
  [0.15, 0.2, 0.3, 0.2, 0.15].forEach((p, j) => {
    const sw = j === 4 ? x + w - cx : Math.round(w * p);
    out += `<rect x="${cx}" y="${y}" width="${sw}" height="1" fill="${c}" fill-opacity="${(o * [0.3, 0.65, 1, 0.65, 0.3][j]).toFixed(3)}"/>`;
    cx += sw;
  });
  return out;
}

const fog = (bands, c = "#b4bcd8") =>
  bands
    .map(
      ([x, y, w, o, d]) =>
        `<g class="px-fog" style="animation-delay:${d}s">${[-2, -1, 0, 1, 2].map((r) => fogRow(x + Math.abs(r) * 2, y + r, w - Math.abs(r) * 4, o * [0.3, 0.6, 1, 0.6, 0.3][r + 2], c)).join("")}</g>`,
    )
    .join("");

// Storm: dark rumbling clouds, the sky flashing with each strike, nine even parallel rain streaks
// fading before the high/low, and two bolts flashing in turn on top.
function storm() {
  let o = `<rect class="px-skyflash" x="-300" y="-12" width="600" height="80" fill="#ffffff"/>`;
  o += `<g class="px-rumble">${g(stormOf(true)(TINY), 1, 14, "", "", 1.1)}${g(stormOf(true)(MID), -1, 20, "", "", 1.35)}${g(stormOf(false)(CLOUD), 3, 21, "", "", 1.3)}</g>`;
  for (let i = 0; i < 9; i++) {
    const len = [5, 4, 6, 4, 5, 3, 6, 4, 5][i],
      x = 3 + i * 2,
      y = 29 + (i % 3) * 1.5;
    o += `<g class="px-pour" style="animation-delay:${-((i * 0.37) % 0.8).toFixed(2)}s;--o:${[1, 0.6, 0.85, 0.5, 0.75, 0.9][i % 6]}"><line x1="${x}" y1="${y}" x2="${(x - len * 0.35).toFixed(2)}" y2="${y + len}" stroke="#5ea8e8" stroke-width="0.9" shape-rendering="geometricPrecision"/></g>`;
  }
  return o + g(BOLT, 7, 30, "px-zap", "", 1.3) + g(BOLT, 16, 32, "px-zap2", "", 1.05);
}

// ---------- Scenes ----------
const SKY = {
  day: ["#f7fcff", "#e4f3ff", "#cde8fd", "#b4dbfb", "#9bcdf6", "#84bff0"],
  hot: ["#e4f1ff", "#eef4f6", "#fbf2dc", "#ffe9b8", "#ffdb96", "#ffcd7a"],
  golden: ["#fff7ea", "#ffe8cc", "#ffd6b6", "#fcc2aa", "#f6aea4", "#ec9a9e"],
  twilight: ["#ffeedd", "#fbd9cf", "#e9c6cf", "#c9b6d2", "#a3a6cf", "#8195c6"],
  night: ["#7480b8", "#5f6ba5", "#4c5891", "#3c477d", "#2e3868", "#222b55"],
  nightCloudy: ["#5f6688", "#4f5677", "#414866", "#353b57", "#2a2f49", "#20243b"],
  partly: ["#f7fcff", "#e6f2fb", "#d2e6f6", "#bdd8ef", "#a8cae7", "#94bcdf"],
  cloudy: ["#f6f7f9", "#e8ecf1", "#d8dee6", "#c7cfda", "#b6c0cd", "#a6b1c0"],
  rain: ["#eef2f6", "#dbe3eb", "#c6d2de", "#b0c0d0", "#9bafc3", "#879eb6"],
  storm: ["#aeb6c4", "#929bad", "#788297", "#606a81", "#4b546b", "#3a4257"],
  snow: ["#ffffff", "#f1f6fb", "#e2ecf5", "#d2e1ef", "#c2d6e8", "#b2cbe1"],
  hail: ["#f0f3f7", "#dfe6ed", "#cdd7e2", "#bac7d6", "#a8b8ca", "#97a9be"],
  wind: ["#f4fcfb", "#e0f3f1", "#cbeae6", "#b5e0da", "#a0d5cf", "#8bcac3"],
  windCloudy: ["#f4f7f8", "#e3ebee", "#d0dde2", "#bccdd5", "#a8bec8", "#95afbb"],
  rainNight: ["#5c6788", "#4c5777", "#3f4967", "#333c58", "#29314a", "#20263c"],
  snowNight: ["#7884ad", "#66729b", "#56618a", "#475279", "#3a4468", "#2e3758"],
  stormNight: ["#4a5268", "#3d4458", "#32384a", "#282d3d", "#1f2331", "#181b26"],
};

const SCENES = {
  sunny: [SKY.day, () => sunMid(22, 1.25, LOOK.normal, -2)],
  hot: [SKY.hot, () => sunMid(21, 1.2, LOOK.hot, -2) + heat()],
  sunset: [SKY.golden, () => sunMid(28, 1.2, LOOK.sunset)],
  // Twilight: the sun moves about 1.5× slower as the day winds down.
  "sunset-late": [SKY.twilight, () => `<g class="px-slow">${sunMid(28, 1.2, LOOK.twilight)}</g>`],
  night: [SKY.night, () => g(MOON, 7, 21, "px-bob", "", 1.6) + nightStars()],
  "night-cloudy": [
    SKY.nightCloudy,
    () =>
      nightStars([0, 3], 0.45) +
      g(MOON, 6, 17, "px-bob", "", 1.5) +
      nightGroup(9, 25, 1.05, -2) +
      nightGroup(1, 31, 1.15, 0) +
      fog([
        [0, 13, 20, 0.2, 0],
        [5, 22, 25, 0.16, -3],
        [0, 37, 24, 0.2, -6],
      ]),
  ],
  partlycloudy: [
    SKY.partly,
    () => sunAt(10, 22, 1.25) + puff(21, 24, 1.1, { back: true, d: -3 }) + group(2, 28, 1.2),
  ],
  cloudy: [
    SKY.cloudy,
    () =>
      group(4, 16, 1.2, true) +
      puff(22, 26, 1, { dark: true, back: true, d: -2 }) +
      group(1, 29, 1.1, false, -3) +
      puff(1, 8, 1, { back: true, d: -4 }),
  ],
  // Fog: a cloud up top with pale bands drifting across the rest of the stub.
  fog: [
    SKY.cloudy,
    () =>
      puff(1, 8, 1, { back: true, d: -4 }) +
      group(4, 14, 1.1, true) +
      fog(
        [
          [0, 25, 26, 0.55, 0],
          [2, 32, 22, 0.5, -4],
          [0, 39, 18, 0.55, -7],
        ],
        "#ffffff",
      ),
  ],
  rainy: [SKY.rain, () => cloudTop(true) + streaks(7, 4, 25)],
  lightning: [SKY.storm, storm],
  snowy: [
    SKY.snow,
    () =>
      cloudTop(false) +
      fall([BIG_FLAKE, FLAKE, SNOWFLAKE, FLAKE, BIG_FLAKE], 5, 1, 15, 29, 3.4, "px-snow"),
  ],
  // The snow is blown sideways under the cloud, past slate wind lines.
  "snowy-windy": [
    SKY.snow,
    () =>
      cloudTop(false) +
      g(slate(SPEED), 9, 27, "px-gust", "--o:.7") +
      fall(
        [SNOWFLAKE, FLAKE, BIG_FLAKE, FLAKE, BIG_FLAKE, FLAKE, FLAKE, BIG_FLAKE, FLAKE, FLAKE],
        10,
        0,
        16,
        27,
        1.7,
        "px-blizzard",
      ),
  ],
  hail: [SKY.hail, () => cloudTop(true) + fall(HAIL, 6, 2, 15, 25, 1.1) + streaks(4, 5, 26)],
  // Night versions: darker skies with night clouds; the rain, snow and hail fall the same way.
  "rainy-night": [SKY.rainNight, () => nightTop() + streaks(7, 4, 25, "#a9c0ee")],
  "lightning-night": [SKY.stormNight, storm],
  "snowy-night": [
    SKY.snowNight,
    () =>
      nightTop() +
      fall([BIG_FLAKE, FLAKE, SNOWFLAKE, FLAKE, BIG_FLAKE], 5, 1, 15, 29, 3.4, "px-snow"),
  ],
  "snowy-windy-night": [
    SKY.snowNight,
    () =>
      nightTop() +
      g(nightWind(SPEED), 9, 27, "px-gust", "--o:.7") +
      fall(
        [SNOWFLAKE, FLAKE, BIG_FLAKE, FLAKE, BIG_FLAKE, FLAKE, FLAKE, BIG_FLAKE, FLAKE, FLAKE],
        10,
        0,
        16,
        27,
        1.7,
        "px-blizzard",
      ),
  ],
  "hail-night": [
    SKY.rainNight,
    () => nightTop() + fall(HAIL, 6, 2, 15, 25, 1.1) + streaks(4, 5, 26, "#a9c0ee"),
  ],
  windy: [SKY.wind, windy],
  // A grey cloud with a white one in front, blown along at the top, slate speed lines and leaves.
  "windy-cloudy": [
    SKY.windCloudy,
    () =>
      `<g class="px-blown">${puff(1, 5, 1, { dark: true, back: true, d: -2 }) + group(5, 13, 1.05, true, -1) + group(1, 18, 1.1)}</g>` +
      g(slate(SPEED), 8, 26, "px-gust", "animation-delay:-0.8s;--o:.55") +
      g(slate(SPEED_CURL), 0, 32, "px-gust", "--o:1") +
      g(LEAF, 0, 27, "px-leaf", "", 1.2) +
      g(LEAF2, 0, 36, "px-leaf", "animation-delay:-2.6s", 1.2),
  ],
};

// Which scene to show for a Home Assistant weather state, given the time of day at that place
// ("day", "golden" around sunset and sunrise, "twilight" just after sunset and before sunrise, or
// "night"), the temperature (°C) and the wind speed (km/h).
export function pickScene(state, { phase = "day", temp = null, wind = null } = {}) {
  const night = phase === "night";
  const n = night ? "-night" : "";
  switch (state) {
    case "sunny":
    case "clear-night":
      if (phase === "golden") return "sunset";
      if (phase === "twilight") return "sunset-late";
      if (night || state === "clear-night") return "night";
      return temp != null && temp >= 30 ? "hot" : "sunny";
    case "partlycloudy":
    case "cloudy":
      return night ? "night-cloudy" : state;
    case "fog":
      return night ? "night-cloudy" : "fog";
    case "rainy":
    case "pouring":
      return "rainy" + n;
    case "lightning":
    case "lightning-rainy":
      return "lightning" + n;
    case "snowy":
    case "snowy-rainy":
      return (wind != null && wind >= 30 ? "snowy-windy" : "snowy") + n;
    case "hail":
      return "hail" + n;
    case "windy":
      return "windy";
    case "windy-variant":
      return "windy-cloudy";
    default:
      return night ? "night-cloudy" : "cloudy";
  }
}

// A scene's parts on their own: its six sky colours (light to deep) and its art as SVG markup in the
// 30×50 grid, for painting one sky behind several scenes.
export function pxParts(scene) {
  const [stops, art] = SCENES[scene] ?? SCENES.cloudy;
  return { stops, art: art() };
}

// ---------- Small icons ----------
// A 13×13 pixel window onto the scene for each forecast day: the deeper end of the scene's own sky
// (so white clouds and snow stand out) with a tiny animated sun, moon, cloud, rain, snow, hail,
// bolt or wind.
const only = (rows, keep) =>
  rows.map((r) => r.replace(/./g, (ch) => (keep.includes(ch) ? ch : ".")));

const SUN11 = [
  ".....R.....",
  ".r...R...r.",
  "..r.....r..",
  "....YYY....",
  "...YHYYY...",
  "RR.YYYYY.RR",
  "...YYYYY...",
  "....YYY....",
  "..r.....r..",
  ".r...R...r.",
  ".....R.....",
];
const CLOUD9 = ["...WW....", "..WWWWWW.", ".WWWWWWWW", "WWWWWWWWW", "VVVVVVVVV"];
const CLOUD11 = [
  "....WWW....",
  "...WWWWW...",
  ".WWWWWWWWW.",
  "WWWWWWWWWWW",
  "WWWWWWWWWWW",
  "VVVVVVVVVVV",
];
const MINI_WIND = [
  "uuuuu.uuu..",
  "...........",
  "..nnnnnnnnn",
  "...........",
  "nnn.nnnnn..",
  "...........",
  "...uuuuuu..",
];
const MINI_BOLT = ["..z", ".z.", "zzz", ".z.", "z.."];

const sunIcon = (x, y, rays = (r) => r) =>
  g(rays(only(SUN11, "R")), x, y, "px-ra") +
  g(rays(only(SUN11, "r")), x, y, "px-rb") +
  g(only(SUN11, "YH"), x, y);

const hotRays = recolour({ R: "O", r: "O" });

// Little things falling from under the cloud: [shape, x, y] each, in turn.
const drip = (items, cls) =>
  items
    .map(([rows, x, y], i) =>
      g(rows, x, y, cls, `animation-delay:${-(i * 0.45).toFixed(2)}s;--o:${[1, 0.75, 0.9][i % 3]}`),
    )
    .join("");

const DROP = ["b", "B"],
  HAIL_S = ["iI", "II"];

const ICONS = {
  sunny: () => sunIcon(1, 1),
  hot: () => sunIcon(1, 1, hotRays),
  night: () =>
    g(MOON, 3, 3, "px-bob") +
    g(STARS.dot, 9, 3, "px-tw", "--o:.9") +
    g(STARS.dot, 10, 9, "px-tw", "animation-delay:-1.5s;--o:.7"),
  partlycloudy: () => sunIcon(-1, -1) + `<g class="px-mdrift">${g(CLOUD11, 2, 7)}</g>`,
  cloudy: () =>
    g(backOf(true)(CLOUD9), 0, 2, "px-mdrift", "animation-delay:-3s") +
    g(CLOUD11, 2, 6, "px-mdrift"),
  fog: () =>
    g(grey(CLOUD9), 2, 1) +
    fog(
      [
        [0, 8, 13, 0.85, 0],
        [1, 11, 11, 0.7, -4],
      ],
      "#ffffff",
    ),
  rainy: () =>
    g(CLOUD11, 1, 1) +
    drip(
      [
        [DROP, 3, 8],
        [DROP, 6, 9],
        [DROP, 9, 8],
      ],
      "px-mfall",
    ),
  lightning: () =>
    g(stormOf(false)(CLOUD11), 1, 1) +
    drip(
      [
        [DROP, 2, 8],
        [DROP, 10, 8],
      ],
      "px-mfall",
    ) +
    g(MINI_BOLT, 5, 7, "px-zap"),
  snowy: () =>
    g(CLOUD11, 1, 1) +
    drip(
      [
        [FLAKE, 2, 8],
        [FLAKE, 7, 9],
      ],
      "px-msnow",
    ),
  hail: () =>
    g(CLOUD11, 1, 1) +
    drip(
      [
        [HAIL_S, 3, 8],
        [DROP, 7, 9],
        [HAIL_S, 9, 8],
      ],
      "px-mfall",
    ),
  windy: () => g(MINI_WIND, 1, 3, "px-mgust", "--o:1"),
  "windy-cloudy": () =>
    g(CLOUD9, 2, 0, "px-mdrift") + g(slate(MINI_WIND), 1, 6, "px-mgust", "--o:1"),
  "snowy-windy": () =>
    g(CLOUD11, 1, 0) +
    g(slate(only(MINI_WIND, "nu").slice(0, 3)), 1, 7, "px-mgust", "--o:1") +
    drip(
      [
        [FLAKE, 2, 9],
        [FLAKE, 8, 9],
      ],
      "px-msnow",
    ),
};

ICONS.sunset = ICONS["sunset-late"] = ICONS.sunny;
ICONS["night-cloudy"] = ICONS.cloudy;

export function pxIcon(scene) {
  const base = scene.replace(/-night$/, "");
  const [stops] = SCENES[scene] ?? SCENES[base] ?? SCENES.cloudy;
  const art = ICONS[scene] ?? ICONS[base] ?? ICONS.cloudy;
  return `<svg class="px-icon" viewBox="0 0 13 13" shape-rendering="crispEdges" aria-hidden="true">${sky(stops.slice(2), 13, 13)}${art()}</svg>`;
}
