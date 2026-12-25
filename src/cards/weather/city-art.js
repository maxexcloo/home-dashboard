// Little pixel landmarks for the clock tickets, in the same letter-grid style as the transport scene:
// the Opera House and the Harbour Bridge for Sydney, N Seoul Tower and Gwanghwamun gate for Seoul.
// Soft colours that sit well on the tickets' sky washes; each stands on a little strip of water or ground.

import { pixelPaths } from "../../lib/pixels.js";

const PAL = {
  // Opera House: pale cream sails, edged in a soft cream shade (no dark outline), with shadowed openings,
  // on a sandstone podium with window slits.
  W: "#faf4d8",
  u: "#ebe1b6",
  U: "#c9b886",
  L: "#d8c99a",
  B: "#d8b98c",
  D: "#bf9c6c",
  F: "#efe2c6",
  I: "#9a7c58",
  // Harbour water.
  "~": "#b9d8ee",
  "=": "#9fc6e4",
  // Harbour Bridge: grey-blue steel, granite pylons.
  g: "#8a98a6",
  G: "#6c7a89",
  p: "#d4c3a3",
  P: "#b3a07e",
  // N Seoul Tower: grey needle, red-and-white antenna, grey cap and shaft, mint-and-white windows.
  t: "#f6f4ef",
  T: "#c6cacf",
  a: "#8d939a",
  x: "#d9574a",
  s: "#b8bdc2",
  S: "#979da3",
  m: "#a8dcd2",
  M: "#82c4b8",
  // Gwanghwamun: slate roofs and their shadow, dancheong green, red pillars, pale stone, dark gateways.
  r: "#556270",
  R: "#3c4753",
  e: "#4f9a80",
  c: "#c0503f",
  k: "#e2d6c0",
  K: "#c4b597",
  o: "#5d4d40",
};

const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill("."));
const rect = (g, x, y, w, h, c) => {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < g[0].length) g[j][i] = c;
};
const dot = (g, x, y, c) => rect(g, x, y, 1, 1, c);

// The Opera House, as it's usually drawn: three tall sails stepping up from the left, each with its
// straight, shadowed opening on the left and its curved back sweeping down to the right; a lower pair
// facing the other way on the right, and the little restaurant sail at the end. Pale cream sails edged
// in a soft cream shade (no dark outline), on a tiered sandstone podium with window slits, over the water.
const OPERA = (() => {
  const W = 40,
    g = grid(W, 21);
  // A sail rising from row `base` to `h` rows high, `w` wide. dir 1: opening on the left, back curving
  // down to the right; dir -1: the mirror image.
  // Edged all round in one-pixel lines: each row widens by at most a pixel, so the tip is pointed and
  // the back curves smoothly out and then falls straight; inside, a shadowed band along the opening.
  const sail = (x0, base, h, w, dir = 1) => {
    let wide = 0;
    for (let y = 0; y < h; y++) {
      const top = base - h + y;
      wide = Math.min(wide + 1, Math.max(1, Math.round(w * Math.pow((y + 1) / h, 0.5))));
      for (let i = 0; i < wide; i++) {
        const x = dir > 0 ? x0 + i : x0 - i;
        dot(
          g,
          x,
          top,
          y === 0 || i === 0 || i === wide - 1 ? "L" : i === 1 ? "U" : i === 2 ? "u" : "W",
        );
      }
    }
  };
  sail(13, 15, 14, 11); // the tallest, at the back
  sail(9, 15, 11, 9); // stepping down to the left
  sail(5, 15, 8, 8);
  sail(30, 15, 9, 9, -1); // the lower pair, facing right
  sail(34, 15, 6, 6, -1);
  sail(38, 16, 4, 4, -1); // the restaurant
  // podium: tiers stepping out, window slits, and the broad base
  rect(g, 4, 15, 32, 1, "B");
  rect(g, 3, 16, 35, 1, "B");
  rect(g, 2, 17, 37, 1, "D");
  for (const x of [9, 10, 14, 15, 16, 21, 22, 27, 28, 29]) dot(g, x, 16, "I");
  rect(g, 0, 18, W, 1, "F");
  rect(g, 0, 19, W, 1, "~");
  rect(g, 0, 20, W, 1, "=");
  for (const x of [5, 14, 23, 32]) dot(g, x, 19, "=");
  return g;
})();

// The Harbour Bridge: a slim lattice arch (top and bottom chords, criss-crossed between) carrying the
// deck on hangers, between two stepped granite pylons, over the harbour.
const BRIDGE = (() => {
  const W = 36,
    g = grid(W, 14),
    x0 = 5,
    x1 = W - 6;
  for (let x = x0; x <= x1; x++) {
    const u = ((x - x0) / (x1 - x0)) * 2 - 1,
      top = Math.round(1 + 7 * u * u);
    const thick = Math.max(1, Math.round(3 * (1 - Math.abs(u))));
    dot(g, x, top, "G");
    for (let k = 1; k <= thick; k++)
      dot(g, x, top + k, k === thick ? "G" : (x + k) % 2 ? "g" : ".");
    if (x % 2 === 0) for (let y = top + thick + 1; y < 9; y++) dot(g, x, y, "g");
  }
  rect(g, 0, 9, W, 1, "G");
  rect(g, 0, 10, W, 1, "g");
  for (const x of [1, W - 5]) {
    rect(g, x, 3, 4, 8, "p");
    rect(g, x + 3, 3, 1, 8, "P");
    rect(g, x + 1, 2, 2, 1, "P");
    rect(g, x, 5, 4, 1, "P");
  }
  rect(g, 0, 11, W, 1, "~");
  rect(g, 0, 12, W, 2, "=");
  for (const x of [7, 15, 23, 30]) dot(g, x, 11, "=");
  return g;
})();

// N Seoul Tower: a grey needle and red-and-white banded antenna, a grey cap over the bulb-shaped pod
// with its band of mint and white windows, a slim grey shaft with a ring, and the mint base building.
const TOWER = (() => {
  const g = grid(13, 33),
    cx = 6;
  const row = (y, half, c) => rect(g, cx - half, y, half * 2 + 1, 1, c);
  rect(g, cx, 0, 1, 4, "a");
  ["x", "x", "t", "x", "x", "t", "x", "x"].forEach((c, k) => row(4 + k, k < 3 ? 0 : 1, c));
  row(12, 1, "T");
  row(13, 2, "T");
  row(14, 3, "T");
  row(15, 4, "t");
  for (let x = cx - 5; x <= cx + 5; x++) {
    dot(g, x, 16, x % 2 ? "m" : "t");
    dot(g, x, 17, x % 2 ? "t" : "m");
  }
  row(18, 5, "M");
  row(19, 4, "T");
  row(20, 3, "T");
  row(21, 2, "S");
  for (let y = 22; y < 29; y++) {
    row(y, 1, "s");
    dot(g, cx + 1, y, "S");
  }
  row(25, 2, "S");
  row(28, 3, "M");
  for (let x = cx - 4; x <= cx + 4; x++) dot(g, x, 29, x % 2 ? "m" : "t");
  row(30, 5, "M");
  row(31, 6, "T");
  row(32, 6, "S");
  return g;
})();

// Gwanghwamun: two tiers of slate roof with upturned eaves and dancheong green beneath, red pillars on
// the upper pavilion, and a pale stone base with three arched gateways (the middle one tallest).
const GATE = (() => {
  const g = grid(34, 17);
  // upper roof
  rect(g, 11, 0, 12, 1, "R");
  rect(g, 8, 1, 18, 1, "r");
  dot(g, 6, 1, "r");
  dot(g, 27, 1, "r");
  rect(g, 6, 2, 22, 1, "r");
  rect(g, 8, 3, 18, 1, "R");
  rect(g, 9, 4, 16, 1, "e");
  for (const x of [10, 14, 19, 23]) rect(g, x, 5, 1, 2, "c");
  rect(g, 11, 5, 3, 2, "k");
  rect(g, 15, 5, 4, 2, "k");
  rect(g, 20, 5, 3, 2, "k");
  // lower roof
  rect(g, 4, 7, 26, 1, "r");
  dot(g, 2, 7, "r");
  dot(g, 31, 7, "r");
  dot(g, 1, 6, "r");
  dot(g, 32, 6, "r");
  rect(g, 2, 8, 30, 1, "r");
  rect(g, 4, 9, 26, 1, "R");
  rect(g, 5, 10, 24, 1, "e");
  // stone base with three gateways
  rect(g, 3, 11, 28, 6, "k");
  rect(g, 3, 11, 28, 1, "K");
  rect(g, 30, 11, 1, 6, "K");
  rect(g, 15, 13, 4, 4, "o");
  rect(g, 16, 12, 2, 1, "o");
  rect(g, 8, 14, 3, 3, "o");
  dot(g, 9, 13, "o");
  rect(g, 23, 14, 3, 3, "o");
  dot(g, 24, 13, "o");
  return g;
})();

const svg = (g, k, cls) =>
  `<svg class="${cls}" viewBox="0 0 ${g[0].length} ${g.length}" width="${g[0].length * k}" height="${g.length * k}" shape-rendering="crispEdges" aria-hidden="true">${pixelPaths(g, PAL)}</svg>`;

export const LANDMARKS = { opera: OPERA, bridge: BRIDGE, tower: TOWER, gate: GATE };
export const landmark = (name, k = 2, cls = "landmark") => svg(LANDMARKS[name], k, cls);
