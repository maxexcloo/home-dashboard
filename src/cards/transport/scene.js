// The transport card: train on top, ferry below, each with
// the home stop in the middle of a little scene. Each direction has a destination sign with a timetable box
// hanging from it (the next two departures as clock times, on time or delayed). On the scene, each
// service is out of sight until it's 30 minutes away, then slides in from its own edge, front first, with
// its minutes to go in a speech bubble. It reaches the home stop DWELL minutes before it's due to leave and
// waits there, just short of the station or wharf, with a blinking "NOW"; at its departure time it runs
// on in the direction it's going, briskly, until it's off the far edge.
//
// renderScene(el, routes, now) builds the card once and then only updates it. Each route is
// { mode: "Train" | "Ferry", to, heading: "left" | "right", amberUnderMins, blinkUnderMins, deps: [{ at, delay }] }
// with deps the departure times (ms, actual, delay included) of its next services. A service usually
// drops out of the data as soon as it leaves, so the card remembers it for a few minutes to show it
// pulling away.

import { C } from "../../lib/config.js";
import { cellPaths, pixelPaths } from "../../lib/pixels.js";
import { onTick } from "../../lib/ticker.js";
import { sleepingKirby, vehicleSvg } from "./vehicles.js";

const MIN = 60000;
const WINDOW = 30; // minutes out when a service appears on the scene
const DWELL = 2; // minutes it waits at the home stop before its departure time
const LEAVE = 0.2; // minutes it takes to run off the far edge once it has gone (about 12 seconds)
const HOLD = 10; // most minutes a service waits at the home stop past its time while the feed still lists it
const POOL = 2; // vehicles per direction, so the next service can come in while one is still on the scene

// ---------- The home stops in pixels: the station and the wharf ----------

const PAL = {
  A: "#e9edf0",
  a: "#7d878f",
  X: "#b3bcc3",
  o: "#f0b63c",
  l: "#cfe3ee",
  L: "#9fbccb",
  D: "#8d8a84",
  H: "#4f4b47",
  Q: "#5a4a3a",
  t: "#6f7b86",
  m: "#5d6b78",
  p: "#b8ad9e",
  P: "#9a8f80",
  O: "#f47b20",
  f: "#00774b",
  Z: "#ffffff",
  w: "#b08a5e",
  W: "#7a5a44",
};

// A tiny drawing kit: a grid of letters, filled with rectangles and strings.
const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill("."));

const rect = (g, x, y, w, h, ch) => {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < g[0].length) g[j][i] = ch;
};

const put = (g, x, y, s) => [...s].forEach((ch, i) => ch !== " " && rect(g, x + i, y, 1, 1, ch));

// The curved white canopy with its yellow trim over a glass shelter; the deck stands in the water on two
// legs. Symmetrical about the middle. The F roundel sits on top of the dome (see EXTRA).
const WHARF = (() => {
  const g = grid(25, 17);
  [
    ".....aaaaaaaaa.....",
    "..aaaAAAAAAAAAaaa..",
    "aaAAAAAAAAAAAAAAAaa",
    "aoooooooooooooooooa",
  ].forEach((r, j) => put(g, 3, 6 + j, r.replace(/\./g, " ")));
  rect(g, 4, 10, 1, 3, "X");
  rect(g, 20, 10, 1, 3, "X");
  rect(g, 6, 10, 13, 2, "l");
  rect(g, 6, 12, 13, 1, "L");
  rect(g, 1, 13, 23, 1, "D");
  rect(g, 1, 14, 23, 1, "H");
  for (const x of [5, 19]) rect(g, x, 15, 1, 2, "Q");
  return g.map((r) => r.join(""));
})();

// The footbridge over the line: a glazed bridge, stairs down each side to the platform, and a wooden
// bench on the platform under the bridge. The T roundel sits on top of the bridge (see EXTRA).
const STATION = (() => {
  const g = grid(31, 19);
  rect(g, 7, 6, 17, 1, "m");
  rect(g, 7, 7, 17, 2, "l");
  for (const x of [7, 11, 15, 19, 23]) rect(g, x, 7, 1, 2, "t");
  rect(g, 7, 9, 17, 1, "t");
  for (let i = 0; i < 7; i++) {
    rect(g, 6 - i, 10 + i, 2, 1, "t");
    rect(g, 23 + i, 10 + i, 2, 1, "t");
  }
  rect(g, 9, 10, 1, 7, "X");
  rect(g, 21, 10, 1, 7, "X");
  // The bench: a backrest, a seat, and short legs, centred under the bridge.
  rect(g, 12, 13, 7, 1, "w");
  rect(g, 12, 14, 1, 1, "W");
  rect(g, 18, 14, 1, 1, "W");
  rect(g, 12, 15, 7, 1, "w");
  rect(g, 12, 16, 1, 1, "W");
  rect(g, 18, 16, 1, 1, "W");
  rect(g, 0, 17, 31, 1, "p");
  rect(g, 0, 18, 31, 1, "P");
  return g.map((r) => r.join(""));
})();

// The T and F roundels: a round 9×9 disc with a thin white letter, drawn in finer 2px pixels (2/3 of a
// grid cell) so it stays small with a crisp letter. (cx, y) is the disc's top centre in grid cells.
const ROUND9 = [
  "..#####..",
  ".#######.",
  "#########",
  "#########",
  "#########",
  "#########",
  "#########",
  ".#######.",
  "..#####..",
];

const LETTER = {
  T: { x: 2, y: 2, rows: ["#####", "..#..", "..#..", "..#..", "..#.."] },
  F: { x: 3, y: 2, rows: ["###", "#..", "###", "#..", "#.."] },
};

const roundel = (cx, y, ring, ch) => {
  const k = 2 / 3,
    cells = [],
    L = LETTER[ch];
  ROUND9.forEach((r, j) => [...r].forEach((c, i) => c === "#" && cells.push([i, j, ring])));
  L.rows.forEach((r, j) =>
    [...r].forEach((c, i) => c === "#" && cells.push([L.x + i, L.y + j, "Z"])),
  );
  return `<g transform="translate(${cx - 4.5 * k} ${y}) scale(${k})">${cellPaths(cells.filter(([i, j, c]) => c === "Z" || !cells.some(([x, y, d]) => d === "Z" && x === i && y === j)).map(([i, j, c]) => [i, j, `fill="${PAL[c]}"`]))}</g>`;
};

const ROUNDEL_CX = { Ferry: 12.5, Train: 15.5 }; // the roundels' centres, in grid cells

// Lamps that light up after dark (.lit), where the beams start: one under each end of the wharf's canopy,
// and one under the middle of the footbridge, over the bench. Off (by day) they are a white-ish bulb.
const lampPx = (xs) =>
  xs
    .map((x) => `<rect class="wlamp" x="${x}" y="10" width="1" height="1" fill="#f4f1ea"/>`)
    .join("");

const EXTRA = {
  Ferry: roundel(ROUNDEL_CX.Ferry, 0, "f", "F") + lampPx([3, 21]),
  Train: roundel(ROUNDEL_CX.Train, 0, "O", "T") + lampPx([15]),
};

export const placeSvg = (mode) => {
  const rows = mode === "Ferry" ? WHARF : STATION;
  const r = pixelPaths(rows, PAL);
  return `<svg class="place" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * 3}" height="${rows.length * 3}" shape-rendering="crispEdges" aria-label="${esc(C.home.suburb)} ${mode === "Ferry" ? "wharf" : "station"}">${r}${EXTRA[mode]}</svg>`;
};

// ---------- The card ----------

// When it rains (a "rain" class on #transport): drops landing on the water or the grass, each a tiny
// splash that spreads and fades, scattered along the scene at their own moments.
const RIPPLES = [
  [6, 0.0, 0],
  [17, 0.9, 2],
  [29, 0.35, 1],
  [41, 1.25, 0],
  [57, 0.6, 2],
  [69, 1.5, 1],
  [81, 0.2, 0],
  [93, 1.05, 2],
]
  .map(([x, t, y]) => `<i class="rip" style="left:${x}%;bottom:${y}px;animation-delay:${t}s"></i>`)
  .join("");

const ICON = {
  Ferry: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/><path d="M4 14l2-6h12l2 6"/><path d="M12 2v6"/></svg>`,
  Train: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/></svg>`,
};

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

// A clock time like 10:42 (12-hour, no am/pm).
const clock = (ms) => {
  const d = new Date(ms);
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
};

function build(el, routes) {
  const side = (r, cls) =>
    `<div class="side ${cls}" data-route="${routes.indexOf(r)}"><span class="sign"><b class="doto">${esc(r?.to ?? "")}</b></span><div class="sched"></div></div>`;
  el.innerHTML = `<div class="l3">${["Train", "Ferry"]
    .map((mode) => {
      const own = routes.filter((r) => r.mode === mode);
      const left = own.find((r) => r.heading === "left") ?? own[0],
        right = own.find((r) => r !== left);
      return `<div class="mode ${mode.toLowerCase()}-l">
      <span class="mono c-${mode.toLowerCase()}">${ICON[mode]}${mode}</span>
      <div class="sides">${side(left, "")}${side(right, "r")}</div>
      <div class="shared ${mode.toLowerCase()}" data-mode="${mode}"><i class="tr-ground ${mode === "Ferry" ? "tr-calm" : ""}"></i>${placeSvg(mode)}${RIPPLES}</div>
    </div>`;
    })
    .join("")}</div>`;

  // The services on each scene: the ones coming in from the left are heading right, and vice versa.
  // Each direction has a couple of vehicles, so the next service can be sliding in while another is still
  // at the home stop or pulling away.
  const vehicles = [];
  el.querySelectorAll(".shared").forEach((line) => {
    const mode = line.dataset.mode,
      ferry = mode === "Ferry";
    const W = line.clientWidth,
      placeW = +line.querySelector(".place").getAttribute("width");
    const lift = ferry ? 8 : 0; // the ferry sits down in the water band at the bottom of the card, its hull on the surface
    const rise = parseFloat(getComputedStyle(line).getPropertyValue("--rise")) || 0; // the grassy bank under the track
    routes.forEach((route, ri) => {
      if (route.mode !== mode) return;
      for (let slot = 0; slot < POOL; slot++) {
        const fromLeft = route.heading === "right";
        const v = Object.assign(document.createElement("div"), {
          className: "tr-vehicle",
          innerHTML: vehicleSvg(ferry ? "ferry" : "train", 3),
        });
        line.append(v);
        v.style.transition = "none";
        v.style.bottom = ferry ? `${3 + lift}px` : `${6 + rise}px`;
        if (!fromLeft) v.querySelector(".tr-body").style.transform = "scaleX(-1)";
        if (ferry) v.classList.add("ferry-v");
        // Depending on its direction, a train runs behind the station (heading right) or in front of it
        // (heading left). Ferries pass behind the wharf.
        const z = !ferry && !fromLeft ? 3 : 1;
        v.style.zIndex = z;
        const fx = {};
        if (ferry) {
          v.insertAdjacentHTML(
            "beforebegin",
            `<i class="tr-ground tr-wake wake-bit ${fromLeft ? "l" : "r"}"></i>`,
          );
          fx.wake = v.previousElementSibling;
          line.insertAdjacentHTML("beforeend", `<span class="splash"></span>`);
          fx.splash = line.lastElementChild;
        } else {
          line.insertAdjacentHTML(
            "beforeend",
            `<span class="windbit ${fromLeft ? "l" : "r"}"><i></i><i></i><i></i></span>`,
          );
          fx.wind = line.lastElementChild;
        }
        v.insertAdjacentHTML(
          "beforeend",
          `<span class="bubble"><span class="doto"></span><span class="min">MIN</span></span>`,
        );
        fx.bubble = v.lastElementChild;
        const w = v.offsetWidth;
        // It stops just short of the station or wharf, and comes in from (and leaves by) the card's edges.
        const stopX = fromLeft ? W / 2 - placeW / 2 - w - 2 : W / 2 + placeW / 2 + 2;
        vehicles.push({
          ri,
          slot,
          ferry,
          fromLeft,
          z,
          v,
          fx,
          w,
          W,
          stopX,
          enterX: fromLeft ? -w : W,
          exitX: fromLeft ? W + 4 : -w - 4,
        });
      }
    });
  });
  // Z's that drift up from just right of the T or F roundel when that mode has stopped for the night
  // (see sleepy()). They sit on the card rather than in the scene, so they can float up out of it.
  el.querySelectorAll(".mode").forEach((modeEl) => {
    const line = modeEl.querySelector(".shared"),
      place = line.querySelector(".place");
    const k = modeEl.getBoundingClientRect().width / modeEl.offsetWidth || 1; // the stage is scaled
    const pr = place.getBoundingClientRect(),
      mr = modeEl.getBoundingClientRect();
    // Clear of the roundel's right edge (it's 18px across), level with its top.
    const left = (pr.left - mr.left) / k + ROUNDEL_CX[line.dataset.mode] * 3 + 9 + 3,
      top = (pr.top - mr.top) / k - 2;
    // When the trains have stopped, Kirby is asleep on the grass bank, a little way left of the station.
    if (line.dataset.mode === "Train")
      line.insertAdjacentHTML(
        "beforeend",
        sleepingKirby("sleeper") + `<div class="zzz kz">${zzz()}</div>`,
      );
    // At the start of the half, so the scene stays its last child (the bleed and water rules rely on that).
    modeEl.insertAdjacentHTML(
      "afterbegin",
      `<div class="zzz" data-mode="${line.dataset.mode}" style="left:${left}px;top:${top}px">${zzz()}</div>`,
    );
    // Lights for after dark (shown with .lit): under the footbridge, a cone of light from the ceiling over
    // the bench; at the wharf, a light at each end of the canopy shining out and down onto the water.
    const px = (pr.left - line.getBoundingClientRect().left) / k,
      py = (pr.top - line.getBoundingClientRect().top) / k;
    const lamp = (cls, x, y, w, h) =>
      `<i class="lamp ${cls}" style="left:${px + x}px;top:${py + y}px;width:${w}px;height:${h}px"></i>`;
    line.insertAdjacentHTML(
      "beforeend",
      line.dataset.mode === "Train"
        ? lamp("down", ROUNDEL_CX.Train * 3 - 16, 33, 32, 18) // from the lamp under the bridge (row 10) to the platform (row 17)
        : lamp("out-l", -39, 17.5, 48, 28) + lamp("out-r", 66, 17.5, 48, 28),
    ); // from the lamps under the canopy's ends, out sideways over the water
  });
  return vehicles;
}

// Pixel Z's in a soft night-time blue, on whole 2px pixels so they stay crisp: a small one, then two
// bigger ones, drifting up one after another.
const Z_SMALL = ["####", "..#.", ".#..", "####"];

const Z_BIG = ["#####", "...#.", "..#..", ".#...", "#####"];

const ZED = (rows) =>
  `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * 2}" height="${rows.length * 2}" shape-rendering="crispEdges" fill="#7f8fc4">${rows.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : ""))).join("")}</svg>`;

const zzz = () =>
  [Z_SMALL, Z_BIG, Z_BIG]
    .map((rows, i) => `<i style="animation-delay:${-i * 1.5}s">${ZED(rows)}</i>`)
    .join("");

// Asleep for the night: no more ferries today (the next one is tomorrow, or there's none), or no train for
// three hours or more.
function sleepy(mode, routes, now) {
  const next = Math.min(
    ...routes
      .filter((r) => r.mode === mode)
      .flatMap((r) => r.deps.map((d) => d.at))
      .filter((at) => at > now),
  );
  if (!Number.isFinite(next)) return true;
  return mode === "Ferry"
    ? new Date(next).toDateString() !== new Date(now).toDateString()
    : next - now >= 3 * 60 * MIN;
}

// A service's identity: its timetabled time, which stays the same when a delay update moves its departure.
const idOf = (d) => d.sched ?? d.at;

// The services on a route's scene right now, soonest first: { m: minutes until it leaves the home stop, gone: how
// far it has run off since it really left (0 to 1), or undefined while it hasn't }. A service only leaves once the
// feed drops it (it has really gone, not just reached its time: a late delay update would otherwise bring it back);
// until then it waits at the home stop, for up to HOLD minutes past its time. Shown from WINDOW minutes before it's due.
const onScene = (route, recent, now) => {
  const live = (route?.deps ?? [])
    .filter((d) => (d.at - now) / MIN <= WINDOW && (d.at - now) / MIN > -HOLD)
    .map((d) => ({ id: idOf(d), m: (d.at - now) / MIN }));
  const off = recent
    .map((d) => ({
      id: idOf(d),
      m: Math.min(0, (d.at - now) / MIN),
      gone: (now - d.goneAt) / (LEAVE * MIN),
    }))
    .filter((d) => d.gone < 1);
  return [...off, ...live].sort((a, b) => (b.gone ?? -1) - (a.gone ?? -1) || a.m - b.m);
};

// Which vehicle shows which service: each keeps the service it had (by its timetabled time, so a delay update,
// even one that reorders the services, doesn't swap them), and the rest are handed out in order. So a train
// waiting at the home stop never swaps places with the one behind it.
function assign(vehicles, items) {
  const free = [...items],
    given = new Map();
  vehicles.forEach((s) => {
    const i = free.findIndex((it) => it.id === s.service);
    if (i >= 0) given.set(s, free.splice(i, 1)[0]);
  });
  vehicles
    .filter((s) => !given.has(s))
    .sort((a, b) => a.slot - b.slot)
    .forEach((s) => given.set(s, free.shift()));
  // A vehicle that's now showing a different service is no longer the one waiting at the home stop.
  vehicles.forEach((s) => {
    const it = given.get(s);
    if (!it || it.id !== s.service) s.atStop = false;
    s.service = it?.id ?? null;
  });
  return given;
}

// Where a vehicle is on its scene, by its service (see onScene; undefined: none). Once a vehicle has pulled in at
// the home stop it stays there until it leaves, even if a delay update puts its time further off.
// Returns whether anything on the page changed.
function place(s, route, item) {
  const { fromLeft, v, fx, w, W, stopX, enterX, exitX } = s;
  const show = (node, on) => node && node.classList.toggle("gone", !on);
  if (!item || item.m > WINDOW) {
    s.atStop = s.leaving = false;
    if (s.drawn === "") return false;
    s.drawn = "";
    [v, fx.wake, fx.splash, fx.wind].forEach((n) => show(n, false));
    return true;
  }
  const m = item.m;
  let x,
    moving = true,
    leaving = false;
  if (item.gone !== undefined) {
    x = stopX + (exitX - stopX) * item.gone;
    leaving = true;
    s.atStop = false;
  } // gone: running off
  else if (m > DWELL && !s.atStop)
    x = enterX + (stopX - enterX) * (1 - (m - DWELL) / (WINDOW - DWELL)); // coming in
  else {
    x = stopX;
    moving = false;
    s.atStop = true;
  } // waiting at the home stop
  x = Math.round(x * 2) / 2; // half a pixel at a time
  Object.assign(s, { x, leaving, m });
  // The pixel font's zero is slashed, so an O stands in for it (as on the clocks).
  // "NOW" while it waits at the home stop on time; minutes again if a delay update puts it later while it waits.
  const due = m <= DWELL,
    text = due ? "NOW" : String(Math.ceil(m)).replace(/0/g, "O");
  const drawn = [x, moving, leaving, text, route.amberUnderMins, route.blinkUnderMins].join();
  if (s.drawn === drawn) return false;
  s.drawn = drawn;
  v.style.left = `${x}px`;
  show(v, true);
  // The bubble: minutes to go, "NOW" while it waits; the number blinks when it's close. Only the text
  // changes, so the blink keeps running. It shows once the whole vehicle is inside the card; the next
  // service in each direction (slot 0) shows it as soon as any of it is in view.
  show(fx.bubble, !leaving && (s.slot === 0 ? x + w > 0 && x < W : x >= 0 && x + w <= W));
  if (fx.bubble.firstChild.textContent !== text) fx.bubble.firstChild.textContent = text;
  fx.bubble.lastChild.style.display = due ? "none" : "";
  fx.bubble.classList.toggle("now", due);
  // Further out than the route's amberUnderMins, the number is the same soft white as "MIN"; closer, amber.
  fx.bubble.classList.toggle(
    "far",
    !due && route.amberUnderMins != null && Math.ceil(m) >= route.amberUnderMins,
  );
  // It blinks when it's close, and while it waits at the home stop ("NOW").
  fx.bubble.classList.toggle(
    "soon",
    due || (route.blinkUnderMins != null && Math.ceil(m) < route.blinkUnderMins),
  );
  // Keep the bubble inside the card while the vehicle is still sliding in from the edge, with its tail
  // pointing at the part of the vehicle that's in view.
  const bw = fx.bubble.offsetWidth,
    mid = x + w / 2;
  const target = (Math.max(x, 0) + Math.min(x + w, W)) / 2;
  const centre = Math.min(Math.max(target, 4 + bw / 2), W - 4 - bw / 2);
  fx.bubble.style.marginLeft = `${centre - mid}px`;
  // The tail stays clear of the rounded corners, and leans toward the vehicle when it's off to one side.
  const tail = Math.max(-(bw / 2 - 10), Math.min(bw / 2 - 10, target - centre));
  fx.bubble.style.setProperty("--tail", `${tail}px`);
  fx.bubble.classList.toggle("tail-l", tail < -2);
  fx.bubble.classList.toggle("tail-r", tail > 2);
  if (fx.wake) {
    const len = leaving ? 110 : 70;
    show(fx.wake, moving);
    Object.assign(fx.wake.style, {
      left: `${fromLeft ? x - len : x + w / 2}px`,
      width: `${w / 2 + len}px`,
      right: "auto",
    });
  }
  if (fx.splash) {
    show(fx.splash, moving);
    fx.splash.classList.toggle("big", leaving); // a bigger splash as a ferry pulls away
    fx.splash.style.left = `${fromLeft ? x - 12 : x + w - 4}px`;
  }
  if (fx.wind) {
    show(fx.wind, moving);
    fx.wind.style.left = `${fromLeft ? x - 24 : x + w + 2}px`;
  }
  return true;
}

// Where two bubbles in a scene would overlap (two services at the home stop at once, say), only the sooner one shows,
// so they never sit half on top of each other.
function hushBubbles(vehicles) {
  const shown = vehicles
    .filter((s) => !s.v.classList.contains("gone") && !s.fx.bubble.classList.contains("gone"))
    .sort((a, b) => a.m - b.m || a.slot - b.slot);
  shown.forEach((s) => s.fx.bubble.classList.remove("hush"));
  const rect = (s) => s.fx.bubble.getBoundingClientRect();
  shown.forEach((s) => {
    const r = rect(s);
    const sooner = shown.find(
      (o) =>
        o !== s &&
        o.ferry === s.ferry &&
        (o.m < s.m || (o.m === s.m && o.slot < s.slot)) &&
        !o.fx.bubble.classList.contains("hush") &&
        (() => {
          const q = rect(o);
          return q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom;
        })(),
    );
    if (sooner) s.fx.bubble.classList.add("hush");
  });
}

// Where two vehicles on the same scene overlap, the one further back (on the back track, or if they're level the
// one pulling away) goes into shade, so they look like they're passing each other rather than crashing. The shade
// is a real shadow: darkest where they overlap and fading out across the
// one behind, which is also a little paler, as if further away; the one in front casts a soft shadow onto it.
const SHADE_FADE = 0.8; // how far across the one behind the shade fades out, past the overlap (of its length)

function dimOverlaps(vehicles) {
  const shown = vehicles.filter((s) => !s.v.classList.contains("gone"));
  const behind = (a, b) => a.z < b.z || (a.z === b.z && a.leaving && !b.leaving);
  const overlap = (a, b) =>
    a !== b && a.ferry === b.ferry && Math.abs(a.x + a.w / 2 - (b.x + b.w / 2)) < (a.w + b.w) / 2;
  shown.forEach((s) => {
    const over = shown.find((o) => overlap(s, o) && behind(s, o));
    s.v.classList.toggle("dim", !!over);
    s.v.classList.toggle(
      "front",
      shown.some((o) => overlap(s, o) && behind(o, s)),
    );
    shade(s, over);
  });
}

// The shade on the one behind: a darkened copy of it, shown through a gradient that's full where the one in front
// covers it and fades out across the rest.
function shade(s, front) {
  let sh = s.v.querySelector(":scope > .shade");
  if (!front) return void sh?.remove();
  if (!sh) {
    sh = document.createElement("span");
    sh.className = "shade";
    sh.append(s.v.querySelector(":scope > .tr-body").cloneNode(true));
    s.v.append(sh);
  }
  const onRight = front.x > s.x,
    cover = Math.max(
      0,
      Math.min(1, (onRight ? s.x + s.w - front.x : front.x + front.w - s.x) / s.w),
    );
  const from = Math.round(cover * 100),
    to = Math.min(100, Math.round((cover + SHADE_FADE) * 100));
  const mask = `linear-gradient(to ${onRight ? "left" : "right"}, #000 ${from}%, rgba(0, 0, 0, 0.55) ${Math.round((from + to) / 2)}%, transparent ${to}%)`;
  if (sh.dataset.mask !== mask) {
    sh.dataset.mask = mask;
    sh.style.webkitMaskImage = mask;
    sh.style.maskImage = mask;
  }
  front.v.style.setProperty("--sx", `${onRight ? -2 : 2}px`); // its shadow falls toward the one behind
}

// The timetable under a sign: the next three departures as clock times, with on time or delayed.
// The first time is bold only once it's within the hour. Tomorrow's services (after a quiet night, say)
// show as "tomorrow" instead of on time.
function fillSched(box, route, now) {
  const next = (route?.deps ?? []).filter((d) => d.at >= now).slice(0, 3);
  const today = new Date(now).toDateString();
  const status = (d) =>
    new Date(d.at).toDateString() !== today
      ? ["tomorrow", " none"]
      : d.delay > 0
        ? ["delayed", " late"]
        : ["on time", ""];
  const html = next.length
    ? next
        .map((d, i) => {
          const [text, cls] = status(d);
          const soon = i === 0 && d.at - now <= 60 * MIN;
          return `<span class="clock${soon ? "" : " later"}">${clock(d.at)}</span><span class="st${cls}">${text}</span>`;
        })
        .join("")
    : `<span class="clock later">—</span><span class="st none">no service</span>`;
  if (box._html !== html) box.innerHTML = box._html = html;
}

// Departures that have really gone, per route: the ones the feed has just dropped around their time (not ones
// it moved to a later time: a delay update keeps the same service, the same timetabled time), each with when it
// went, kept for LEAVE minutes so it can be seen pulling away.
function remember(prev, before, route, now) {
  const fresh = route?.deps ?? [];
  const dropped = (before?.deps ?? [])
    .filter(
      (d) =>
        d.at <= now + DWELL * MIN &&
        !fresh.some((f) => idOf(f) === idOf(d)) &&
        !prev.some((p) => idOf(p) === idOf(d)),
    )
    .map((d) => ({ ...d, goneAt: now }));
  return [...prev, ...dropped].filter((d) => now - d.goneAt < LEAVE * MIN);
}

// Put every vehicle where its service is now.
function moveVehicles({ routes, recent, vehicles }) {
  const now = Date.now();
  let moved = false;
  routes.forEach((route, ri) => {
    const own = vehicles.filter((s) => s.ri === ri),
      given = assign(own, onScene(route, recent[ri], now));
    own.forEach((s) => {
      if (place(s, route, given.get(s))) moved = true;
    });
  });
  if (!moved) return;
  dimOverlaps(vehicles);
  hushBubbles(vehicles);
}

// One state per card element (the samples page shows several).
const states = new WeakMap();

export function renderScene(el, routes) {
  let state = states.get(el);
  if (!state || !el.querySelector(".l3")) {
    state = { el, routes, recent: routes.map(() => []), vehicles: build(el, routes) };
    states.set(el, state);
    // Real minutes move things slowly, so once a second is plenty, except while one is pulling away.
    let last = 0;
    const stop = onTick((ts) => {
      if (!state.el.isConnected) return stop();
      if (ts - last < 1000 && !state.vehicles.some((s) => s.leaving)) return;
      last = ts;
      moveVehicles(state);
    });
    moveVehicles(state);
    // The bubbles are placed by their width, which changes once the pixel font has loaded.
    document.fonts?.ready.then(() => {
      state.vehicles.forEach((s) => (s.drawn = null));
      moveVehicles(state);
    });
  }
  const now = Date.now();
  state.recent = routes.map((r, i) => remember(state.recent[i] ?? [], state.routes[i], r, now));
  state.routes = routes;
  el.querySelectorAll(".side[data-route]").forEach((sideEl) =>
    fillSched(sideEl.querySelector(".sched"), routes[+sideEl.dataset.route], now),
  );
  el.querySelectorAll(".zzz[data-mode]").forEach((z) => {
    const asleep = sleepy(z.dataset.mode, routes, now);
    z.classList.toggle("on", asleep);
    z.closest(".mode").classList.toggle("asleep", asleep);
  });
}
