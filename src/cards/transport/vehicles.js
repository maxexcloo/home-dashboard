// A little pixel ferry or train on each transport stub.
// The strip is a stretch of water or track ending at the home stop, which is the edge of the
// strip: on the right for routes heading right, on the left for the others (config.js heading). The next
// service appears on the line once it's 30 minutes away, at the spot for its minutes to go (the far
// end at 30 minutes), and moves toward the home stop as they count down; when it leaves it carries on
// past the edge and out of sight. A ferry leaves a wake of waves behind it on otherwise calm water.
// When there's no service for over an hour (overnight, say), the ferry or train is parked at the
// right end with a little Kirby asleep on it (sitting on the ferry's cabin, squished flat on the
// train's back car), and Z's floating up.
//
// Pixels are 2px. The animations are CSS classes (.tr-…) in transport.css.

import { pixelPaths } from "../../lib/pixels.js";

const PAL = {
  // ferry: green hull, cream cabin, blue windows, yellow funnel
  g: "#2e7d4f",
  G: "#256a42",
  w: "#f6efe0",
  b: "#5b8fc9",
  y: "#f2c14e",
  // train: silver body, dark windows, yellow stripe, darker underside, black wheels
  s: "#c9ced6",
  S: "#aab1bb",
  d: "#3e5a7a",
  k: "#3b352f",
  // sleeping Kirby: dark outline, pink body with shade and highlight, purple nightcap with a gold band
  // and cream pom-pom, closed eyes, blush, red feet; Z's in solid coral
  o: "#3a2238",
  p: "#f6b3cb",
  q: "#e48fb0",
  P: "#fde3ec",
  v: "#7f4fc0",
  V: "#a77ee0",
  O: "#f6e3a1",
  r: "#ee7b9e",
  R: "#d6334a",
  Z: "#de6a86",
};

// Fill a grid with a shape, then trace a 1-pixel outline around everything filled.
function outlined(w, h, fill, edge = "o") {
  const g = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => fill(x, y) || "."),
  );
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y][x] !== "." && g[y][x] !== edge;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (
        g[y][x] === "." &&
        (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))
      )
        g[y][x] = edge;
  return g.map((r) => r.join(""));
}

// Kirby fast asleep, in two poses. Both have a purple nightcap with a gold band whose tip flops down
// the back to a cream pom-pom, closed eyes, rosy cheeks and red feet.
// On the ferry: sitting up, round, on the cabin roof.
const KIRBY_SIT = outlined(16, 14, (x, y) => {
  const cx = 8.5,
    cy = 7.6,
    r = 5.4;
  const body = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r && y <= 11;
  if (y === 12 && ((x >= 3 && x <= 6) || (x >= 10 && x <= 13))) return "R"; // feet
  if ((x === 4 && y === 2) || (x === 3 && (y === 2 || y === 3)) || (x === 2 && y === 4)) return "v"; // the cap's tip
  if ((x === 1 || x === 2) && (y === 5 || y === 6)) return "O"; // pom-pom
  if (!body) return null;
  if (y < 4.6) return (x + y) % 5 === 0 ? "V" : "v"; // cap, with a few paler folds
  if (y < 5.6) return "y"; // gold band
  if (y === 7 && (x === 6 || x === 7 || x === 10 || x === 11)) return "o"; // closed eyes
  if (y === 8 && (x === 4 || x === 5 || x === 12 || x === 13)) return "r"; // cheeks
  if (y === 6 && x === 5) return "P"; // highlight
  if (y >= 10 || x >= 13) return "q"; // shade
  return "p";
});

// Kirby is drawn a little smaller than the vehicles (1.5px pixels) so it stays clear of two-line
// destination names.
const KIRBY_PX = 1.5;

const FERRY = [
  "......yy........",
  ".....wwww.......",
  "...wwwwwwwwww...",
  "..wbwbwbwbwbww..",
  ".gggggggggggggg.",
  "..GGGGGGGGGGGG..",
  "...GGGGGGGGGG...",
];
const CAR = [
  ".ssssssssssss.",
  "sdsdsdsdsdsdss",
  "ssssssssssssss",
  "yyyyyyyyyyyyyy",
  "SSSSSSSSSSSSSS",
  "..k.k....k.k..",
];

// Cars joined by couplers, so it reads as a whole train (two on the stubs; longer where there's room).
const trainRows = (cars) =>
  CAR.map((r, j) =>
    Array(cars)
      .fill(r)
      .join(j === 4 ? "k" : "."),
  );

const TRAIN = trainRows(2);

// The train's windows (d) and body (s, S, y), and the ferry's windows (b), are tagged so they can change
// after dark: windows lit, the train's body dimmed (see scene.css).
const TAG = { d: "win", s: "b-s", S: "b-S", y: "b-y", b: "win" };

const px = (rows, y0 = 0) => pixelPaths(rows, PAL, y0, TAG);

// The ferry bobs as a whole; the train's body rocks while its wheels (bottom row) stay on the rail.
export function vehicleSvg(kind, cars = 2) {
  const rows = kind === "ferry" ? FERRY : cars === 2 ? TRAIN : trainRows(cars);
  const art =
    kind === "ferry"
      ? `<g class="tr-bob">${px(rows)}</g>`
      : `<g class="tr-rock">${px(rows.slice(0, -1))}</g>${px(rows.slice(-1), rows.length - 1)}`;
  return `<svg class="tr-body" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * 2}" height="${rows.length * 2}" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`;
}

const sprite = (rows, cls, k = 2) =>
  `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * k}" height="${rows.length * k}" shape-rendering="crispEdges" aria-hidden="true">${px(rows)}</svg>`;

// Kirby fast asleep, sitting up in its nightcap (for the transport card's grass when the trains have stopped).
export const sleepingKirby = (cls = "") => sprite(KIRBY_SIT, cls, KIRBY_PX);
