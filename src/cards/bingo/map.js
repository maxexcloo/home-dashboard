// Bingo's house map, the round 54 "X1 refined" design: a plan of the rooms, the room
// Bingo is in outlined in its colour with the floor turning clean lane by lane as it goes, and Bingo, its dock and
// everything moving drawn on top as gentle SMIL loops (bolts while it charges, notes on the way home, bubbles while
// it washes its mop, dust kicked up when it's stuck…). Drawn to the box's exact size.
//
// Home Assistant only knows the room Bingo is in, not which rooms it has finished, so during a run the other rooms
// are drawn plain; on the dock after a run they're all clean. Rooms are matched to the plan by name.

import { C } from "../../lib/config.js";

const svg = (p, s = 14) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

const IC = { check: `<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>` };
let seed = 17;
const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

// Each state's colour, and which picture of the house it uses (pause and stuck look the same; so do the dock states).
const COL45 = {
  vac: "#1f8a4c",
  mop: "#3a8bc0",
  dock: "#8a6a10",
  need: "#c76a10",
  stuck: "#c76a10",
  wash: "#3a8bc0",
  dry: "#3a8bc0",
  bin: "#8a6a10",
  home: "#1f8a4c",
  recharge: "#8a6a10",
  dirty: "#c76a10",
  full: "#1f8a4c",
  pause: "#c76a10",
};

const MAPK = {
  dock: "dock",
  full: "dock",
  dry: "dock",
  bin: "dock",
  vac: "vac",
  mop: "mop",
  stuck: "stuck",
  pause: "stuck",
  wash: "wash",
  recharge: "recharge",
  need: "need",
  dirty: "dirty",
  home: "home",
};
export const PLAN_ROOMS = Object.keys(C.vacuum.plan(0, 0));
let CUR = "",
  MID = false;

// Optional, for a run of chosen rooms: how far through the room it's in Bingo is (0 to 1, from the start of the room),
// the rooms already done, and the rooms still to come. Without them the map looks as it always has.
let PROG = null,
  DONE = new Set(),
  QUEUE = new Set();

// How Bingo moves through the room it's in, top to bottom as the room goes from start to done (with PROG):
// "lanes" back and forth lane by lane; "row" straight down the middle, the clean floor filling down behind it;
// "line" the same with a line across the room at Bingo, like a timeline's now; "rail" down a track by the wall.
let SWEEP = "lanes";

// How clean and dirty floors look: CLEANF the colour of floor Bingo has cleaned; DIRT how dirty floor is drawn
// ("dots" fine dust as before, "more" heavier dust, "crumbs" dust with crumbs, hairs and dust bunnies).
let CLEANF = "#fdfaf4",
  DIRT = "dots";

// Following a real run, where Bingo will be a little later ({ to: roomP, secs }): it glides there along its lane and
// stays, instead of playing a short loop.
let GLIDE = null;

// What each room looks like: "now" (Bingo's cleaning it), "wait" (it stopped there and needs you), "done" (clean,
// ticked) or "plain".
const roomState = (k, n) => {
  const here = CUR && n.toLowerCase() === CUR.toLowerCase();
  // Out cleaning, the room Bingo is in is always the one being cleaned, even if it was done earlier in the run.
  if (here && (k === "vac" || k === "mop" || k === "stuck")) return "now";
  if (DONE.has(n.toLowerCase())) return "done";
  if (QUEUE.has(n.toLowerCase()) && !here) return "left";
  if (k === "vac" || k === "mop" || k === "stuck") return here ? "now" : "plain";
  if (k === "need" || k === "dirty") return MID ? (here ? "wait" : "plain") : "done";
  if (k === "wash" || k === "recharge") return "plain";
  return "done";
};

let BPOS = [0, 0]; // where Bingo is drawn, for its speech bubble
let LANE45 = null,
  DOCK45 = null;
let FX = ""; // moving bits found while drawing the plan (sparkles), drawn on the moving layer
function map45(k, W, H) {
  const L = C.vacuum.plan(W, H),
    out = k === "vac" || k === "mop" || k === "stuck" || k === "home",
    atDock = ["wash", "recharge", "dirty"].includes(k);
  const roomP = PROG ?? (k === "vac" ? 0.45 : 0.6); // how far through the room it's in
  FX = "";
  let g = `<defs><pattern id="pl${W}${H}" width="72" height="11" patternUnits="userSpaceOnUse"><path d="M0 .5H72M30 .5v11" stroke="#ebe1d2" stroke-width=".7"/></pattern></defs>`;
  seed = 17;
  PLAN_ROOMS.forEach((n) => {
    const [x, y, w, h] = L[n],
      s0 = roomState(k, n),
      s = atDock && s0 === "now" ? "left" : s0;
    // Rooms Bingo hasn't been to yet are dusty; rooms it's done are clean (tinted, ticked).
    const DUST45 = "#ebe0cd",
      fill =
        s === "done"
          ? CLEANF
          : s === "wait"
            ? "#fbf0e2"
            : s === "left" || s === "now"
              ? DUST45
              : "#fffdf8";
    const now = s === "now";
    g += `<rect x="${x + 0.75}" y="${y + 0.75}" width="${w - 1.5}" height="${h - 1.5}" rx="7" fill="${fill}" stroke="${now ? COL45[k] : s === "wait" ? "#e8a35a" : "#e6ddcf"}" stroke-width="${now ? 1.8 : 1.2}"/>`;
    const dust = (inClean) => {
      const heavy = DIRT !== "dots",
        per = heavy ? 95 : 150;
      for (let d = 0; d < (w * h) / per; d++) {
        const dx = x + 5 + rnd() * (w - 10),
          dy = y + 17 + rnd() * (h - 21),
          r = heavy ? 0.7 + rnd() * 0.9 : 0.55 + rnd() * 0.65;
        if (!inClean(dx, dy))
          g += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${r.toFixed(2)}" fill="${heavy ? "#b8a689" : "#c9bba3"}" opacity="${heavy ? ".75" : ".6"}"/>`;
      }
      if (DIRT !== "crumbs") return;
      // Crumbs, a stray hair or two and the odd dust bunny, so dirty floor reads as dirty at a glance.
      for (let d = 0; d < Math.max(2, (w * h) / 650); d++) {
        const cx = x + 8 + rnd() * (w - 16),
          cy = y + 19 + rnd() * (h - 25);
        if (inClean(cx, cy)) continue;
        const kind = rnd();
        if (kind < 0.45)
          g += `<path d="M${(cx - 1.4).toFixed(1)} ${cy.toFixed(1)}l1.2 -1.3 1.6 .5 -.3 1.5 -1.7 .6z" fill="#a8916b"/>`;
        else if (kind < 0.75)
          g += `<path d="M${cx.toFixed(1)} ${cy.toFixed(1)}q2 -2.4 4 -.6t4 -.8" fill="none" stroke="#8f8170" stroke-width=".55" stroke-linecap="round" opacity=".8"/>`;
        else
          g += `<g opacity=".8"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.1" fill="#cfc4b4"/><circle cx="${(cx + 1.8).toFixed(1)}" cy="${(cy + 0.6).toFixed(1)}" r="1.6" fill="#c3b7a6"/><circle cx="${(cx - 1.3).toFixed(1)}" cy="${(cy + 0.9).toFixed(1)}" r="1.3" fill="#d8cebf"/></g>`;
      }
    };
    if (s === "left") dust(() => false);
    if (now) {
      // Bingo goes back and forth in lanes as wide as itself. Exactly where it has been is clean floor
      // (the lanes it's finished, and the one it's on up to Bingo); everywhere it hasn't been yet stays dusty.
      // Following progress, the lanes start just under the room's name, so Bingo never covers it.
      const top = PROG != null ? y + 18 : y + 2,
        n = Math.max(3, Math.floor((y + h - 2 - top) / 13)),
        lh = (y + h - 2 - top) / n;
      let pos = roomP * n,
        li = Math.min(n - 1, Math.floor(pos)),
        dir = li % 2 ? -1 : 1,
        f = PROG != null ? Math.min(0.95, Math.max(0.05, pos - li)) : k === "mop" ? 0.62 : 0.5;
      let x0 = x + 2 + lh / 2,
        x1 = x + w - 2 - lh / 2,
        bx = dir > 0 ? x0 + (x1 - x0) * f : x1 - (x1 - x0) * f,
        by = top + lh * (li + 0.5);
      let cy0 = top + lh * li,
        clip = `cl${W}${H}${k}`;
      let inClean = (px, py) => py < cy0 || (py < cy0 + lh && (dir > 0 ? px < bx : px > bx));
      // Straight down: Bingo's height in the room is how far through it it is; everything above it is clean.
      const down = PROG != null && SWEEP !== "lanes",
        yTop = y + 20,
        yBot = y + h - 9;
      if (down) {
        by = yTop + (yBot - yTop) * roomP;
        bx = SWEEP === "rail" ? x + 12 : x + w / 2;
        dir = 1;
        li = 1;
        cy0 = by;
        inClean = (px, py) => py < by - 4;
      }
      g += `<defs><clipPath id="${clip}"><rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="6"/></clipPath>
        <filter id="soft${clip}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.4"/></filter>
        <linearGradient id="wet${clip}" x1="${dir > 0 ? 0 : 1}" x2="${dir > 0 ? 1 : 0}"><stop offset="0" stop-color="#8cc3e6" stop-opacity="0"/><stop offset="1" stop-color="#8cc3e6" stop-opacity=".4"/></linearGradient></defs><g clip-path="url(#${clip})">`;
      // The clean floor: warm cream boards (rows of planks with staggered joints), shown only where Bingo has
      // been; the edge is soft so it reads as floor, not a box.
      let boards = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${CLEANF}"/>`;
      g += down
        ? `<mask id="cm${clip}"><g filter="url(#soft${clip})" fill="#fff"><rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${by - y}"/></g></mask><g mask="url(#cm${clip})">${boards}</g>`
        : `<mask id="cm${clip}"><g filter="url(#soft${clip})" fill="#fff">${li ? `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${cy0 - y + 4}"/>` : ""}
        <rect x="${dir > 0 ? x - 4 : bx}" y="${cy0 - 0.5}" width="${dir > 0 ? bx - x + 4 : x + w - bx + 4}" height="${lh + 0.5}" rx="${lh / 2}"/></g></mask><g mask="url(#cm${clip})">${boards}</g>`;
      if (down && SWEEP === "line")
        g += `<line x1="${x + 5}" x2="${x + w - 5}" y1="${by}" y2="${by}" stroke="${COL45[k]}" stroke-width="1" stroke-dasharray="2 3" stroke-linecap="round" opacity=".55"/>`;
      if (down && SWEEP === "rail")
        g += `<line x1="${bx}" x2="${bx}" y1="${yTop}" y2="${yBot}" stroke="#e2d9cb" stroke-width="2.4" stroke-linecap="round"/><line x1="${bx}" x2="${bx}" y1="${yTop}" y2="${by}" stroke="${COL45[k]}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
      dust(inClean);
      // A few sparkles on the floor it's cleaned.
      const sp = [];
      for (let d = 0, tries = 0; d < 4 && tries < 40; tries++) {
        const sx = x + 8 + rnd() * (w - 16),
          sy = y + 18 + rnd() * (h - 24);
        if (
          !inClean(sx, sy) ||
          Math.hypot(sx - bx, sy - by) < 14 ||
          (k === "mop" && Math.abs(sy - by) < lh / 2) ||
          sp.some(([a, b]) => Math.hypot(a - sx, b - sy) < 22)
        )
          continue;
        d++;
        sp.push([sx, sy]);
        FX += `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})"><path d="M0 -3.6Q0 0 3.6 0Q0 0 0 3.6Q0 0 -3.6 0Q0 0 0 -3.6Z" fill="#7fc495"><animate attributeName="opacity" values="1;.25;1" dur="${1.8 + d * 0.4}s" begin="${d * 0.5}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="scale" values="1;.6;1" dur="${1.8 + d * 0.4}s" begin="${d * 0.5}s" repeatCount="indefinite" additive="sum"/></path></g>`;
      }
      if (k === "mop" && down) {
        // Mopping straight down: a damp band just above Bingo, drying further up.
        g += `<rect x="${x}" y="${by - 14}" width="${w}" height="12" fill="#8cc3e6" opacity=".22" filter="url(#soft${clip})"/>`;
      } else if (k === "mop") {
        // The wet trail on the lane it's on, fading as it dries behind it; the lane before it, just damp.
        const tl = Math.min(dir > 0 ? bx - x : x + w - bx, w * 0.6);
        g += `<rect x="${dir > 0 ? bx - tl : bx}" y="${by - lh / 2 + 1}" width="${tl}" height="${lh - 2}" fill="url(#wet${clip})"/>`;
        if (li)
          g += `<rect x="${x}" y="${cy0 - lh + 1}" width="${w}" height="${lh - 2}" fill="#8cc3e6" opacity=".08" filter="url(#soft${clip})"/>`;
      }
      // Where it glides to next: further along this lane, or to the lane's end if it turns before then.
      let bx2 = null;
      if (GLIDE && !down) {
        const pos2 = GLIDE.to * n;
        bx2 =
          Math.floor(pos2) === li
            ? dir > 0
              ? x0 + (x1 - x0) * (pos2 - li)
              : x1 - (x1 - x0) * (pos2 - li)
            : dir > 0
              ? x1
              : x0;
      }
      BPOS = [bx, by];
      LANE45 = { bx, by, dir, lh, x, y, w, h, x0, x1, clip, down, bx2, secs: GLIDE?.secs };
      g += "</g>";
    }
    const lc = now ? COL45[k] : s === "left" ? "#a39a90" : s === "wait" ? "#c76a10" : "#6b625a";
    g += `<text x="${x + 7}" y="${y + 13.5}" font-family="JetBrains Mono, monospace" font-size="8" font-weight="600" fill="${lc}">${n.toUpperCase()}</text>`;
    // Done: a tick right after the room's name (8px mono caps, like the chart labels: 4.8px a letter).
    if (s === "done")
      g += `<g color="#3fa35f">${svg(IC.check, 9).replace("<svg", `<svg x="${(x + 7 + n.length * 4.8 + 3).toFixed(1)}" y="${y + 6}"`)}</g>`;
  });
  // The dock in its room's bottom-right corner, with the same padding from the walls as the room's name.
  const [hx, hy, hw, hh] = L[C.vacuum.dockRoom],
    dw = 15,
    dh = Math.min(21, hh - 12),
    dx = hx + hw - 7 - dw,
    dy = hy + hh - 6 - dh;
  DOCK45 = { dx, dy, dw, dh, hx, hy, hw, hh };
  if (!out) BPOS = [dx - 10, dy + dh / 2];
  if (k === "home") BPOS = [dx - 44, dy + dh / 2];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible">${g}</svg>`;
}

const A53 = (attr, values, dur, extra = "") =>
  `<animate attributeName="${attr}" values="${values}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
const T53 = (type, values, dur, extra = "") =>
  `<animateTransform attributeName="transform" type="${type}" values="${values}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;

// Bingo from above: a round body, its colour ring and centre dot; extra bits drawn under it.
const disc53 = (col, under = "", over = "") =>
  `${under}<circle r="6.5" fill="#fffdf8" stroke="${col}" stroke-width="1.6"/><circle r="2.2" fill="${col}"/>${over}`;

// A side brush at Bingo's front corner, spinning.
const brush53 = (dir) =>
  `<g transform="translate(${dir * 5} 4.5)"><g>${[0, 120, 240].map((a) => `<path d="M0 0l2.6 0" transform="rotate(${a})" stroke="#a39a90" stroke-width=".8" stroke-linecap="round"/>`).join("")}${T53("rotate", "0;360", 0.5)}</g></g>`;

// The dock: a little tower with a water window. tank: "clean" (blue), "empty" (blinking), "dirty" (murky, blinking).
function dock53(tank = "clean", led = "#cfc4b2", ledAnim = "", hl = "") {
  const { dx, dy, dw, dh } = DOCK45,
    halo = hl
      ? `<rect x="${dx - 3.5}" y="${dy - 3.5}" width="${dw + 7}" height="${dh + 7}" rx="5.5" fill="${hl}" opacity=".16"><animate attributeName="opacity" values=".1;.22;.1" dur="2.4s" repeatCount="indefinite"/></rect>`
      : "",
    wx = dx + 2.5,
    ww = dw - 5,
    wy = dy + 4,
    wh = dh - 8;
  const water =
    tank === "empty"
      ? `<rect x="${wx}" y="${wy + wh - 1.6}" width="${ww}" height="1.6" fill="#8cc3e6" opacity=".6"/>`
      : tank === "dirty"
        ? `<rect x="${wx}" y="${wy + 1}" width="${ww}" height="${wh - 1}" fill="#b3a483" opacity=".55"/>${[0, 1, 2].map((i) => `<circle cx="${wx + 1.5 + i * 2}" cy="${wy + wh - 1}" r=".6" fill="#d9ccb2">${A53("cy", `${wy + wh - 1};${wy + 2}`, 1.6, `begin="${i * 0.5}s"`)}${A53("opacity", "0;1;0", 1.6, `begin="${i * 0.5}s"`)}</circle>`).join("")}`
        : `<rect x="${wx}" y="${wy + wh * 0.35}" width="${ww}" height="${wh * 0.65}" fill="#8cc3e6" opacity=".55"/>`;
  const warn = hl
    ? `<rect x="${wx - 1}" y="${wy - 1}" width="${ww + 2}" height="${wh + 2}" rx="2" fill="none" stroke="${hl}" stroke-width="1.2" opacity=".5">${tank === "empty" || tank === "dirty" ? A53("opacity", ".3;.65;.3", 2.4) : ""}</rect>`
    : "";
  return `${halo}<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="3" fill="#e6ddcf"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="1.5" fill="#fbf7f0"/>${water}${warn}
    <circle cx="${dx + dw / 2}" cy="${dy + 2}" r=".9" fill="${led}">${ledAnim}</circle>`;
}

// The bubble when Bingo needs you: one short line, the same padding all round, and it blinks.
const SAY53 = {
  need: "Out of water! Refill me?",
  dirty: "My dirty water's full!",
  stuck: "I'm stuck! Lift me out?",
};

function bubble53(w, h, text) {
  const [bx, by] = BPOS,
    bw = text.length * 5.42 + 18,
    left = Math.max(4, Math.min(w - bw - 4, bx - bw / 2)),
    gap = 17,
    below = by - gap - 21 < 2,
    top = below ? by + gap : by - gap - 21;
  return `<div class="bx-bubble${below ? " dn" : ""}" style="left:${left}px;top:${top}px;--tx:${bx - left}px">${text}</div>`;
}

// Everything Bingo does, per status. v: "x1" Bingo travels its lane, "x2" Bingo stays put and works.
function actor53(k, v) {
  const [bx, by] = BPOS,
    col = COL45[k] ?? COL45[MAPK[k]] ?? "#8a6a10";
  const at = (inner, anim = "") =>
    `<g transform="translate(${bx} ${by})">${anim ? `<g>${inner}${anim}</g>` : inner}</g>`;
  if ((k === "vac" || k === "mop") && !LANE45) return at(disc53(col)); // no room to clean in: just Bingo
  if (k === "vac" || k === "mop") {
    if (LANE45.down) {
      const side = SWEEP === "rail" ? "0 0;0 -1.2;0 0;0 1.2;0 0" : "0 0;-4 0;0 0;4 0;0 0";
      return at(disc53(col, k === "vac" ? brush53(1) : ""), T53("translate", side, 1.6));
    }
    const { dir, lh, x1, x0 } = LANE45,
      reach =
        PROG != null
          ? Math.max(4, Math.min(14, (dir > 0 ? x1 - bx : bx - x0) * 0.9))
          : Math.max(10, (dir > 0 ? x1 - bx : bx - x0) * 0.75);
    const lane = `x="${bx}" y="${by - lh / 2 + 0.5}" height="${lh - 1}"`;
    if (LANE45.bx2 != null) {
      // Gliding forward at the pace it's cleaning, the floor turning clean (or wet) right behind it; nothing loops
      // back. Its brushes spin and it rocks a little as it works.
      const { bx2, secs } = LANE45,
        d = Math.abs(bx2 - bx),
        once = `dur="${secs}s" fill="freeze"`;
      const strip = `<rect ${lane} width="0" fill="${k === "mop" ? "#8cc3e6" : CLEANF}" opacity="${k === "mop" ? 0.4 : 1}"><animate attributeName="width" values="0;${d.toFixed(1)}" ${once}/>${dir < 0 ? `<animate attributeName="x" values="${bx};${bx2.toFixed(1)}" ${once}/>` : ""}</rect>`;
      const wake =
        k === "mop"
          ? `<rect x="${-dir * 11 - (dir > 0 ? 3 : 0)}" y="-2.6" width="3" height="1.2" rx=".6" fill="#fff" opacity=".9"/>`
          : "";
      return (
        strip +
        `<g transform="translate(${bx} ${by})"><animateTransform attributeName="transform" type="translate" values="${bx} ${by};${bx2.toFixed(1)} ${by}" ${once}/><g>${disc53(col, wake + (k === "vac" ? brush53(dir) : ""))}${T53("translate", "0 0;0 .5;0 0;0 -.5;0 0", 0.8)}</g></g>`
      );
    }
    if (v === "x1") {
      // Bingo drives along its lane; the floor behind it turns clean (or wet) as it goes, then the loop starts over.
      const grow = (fill, op = 1) =>
        `<rect ${lane} width="0" fill="${fill}" opacity="${op}">${A53("width", `0;${reach};${reach}`, 6, `keyTimes="0;.85;1"`)}${dir < 0 ? A53("x", `${bx};${bx - reach};${bx - reach}`, 6, `keyTimes="0;.85;1"`) : ""}</rect>`;
      const strip = k === "mop" ? grow("#8cc3e6", 0.4) : grow("#fdfaf4");
      const move = T53(
        "translate",
        `${bx} ${by};${bx + dir * reach} ${by};${bx + dir * reach} ${by}`,
        6,
        `keyTimes="0;.85;1" additive="replace"`,
      );
      const wake =
        k === "mop"
          ? `<rect x="${-dir * 11 - (dir > 0 ? 3 : 0)}" y="-2.6" width="3" height="1.2" rx=".6" fill="#fff" opacity=".9"/>`
          : "";
      return strip + `<g>${disc53(col, wake + (k === "vac" ? brush53(dir) : ""))}${move}</g>`;
    }
    // In place: brushes spin and dust gets pulled in; or water drips behind and a sheen runs along the wet trail.
    let fx = "";
    if (k === "vac")
      fx =
        [
          [16, -4, 0],
          [22, 3, 0.4],
          [13, 5, 0.8],
          [27, -2, 1.2],
        ]
          .map(
            ([ox, oy, b]) =>
              `<circle cx="${dir * ox}" cy="${oy}" r=".9" fill="#bfb29a">${A53("cx", `${dir * ox};${dir * 6}`, 1.6, `begin="${b}s"`)}${A53("cy", `${oy};0`, 1.6, `begin="${b}s"`)}${A53("opacity", "0;1;0", 1.6, `begin="${b}s"`)}</circle>`,
          )
          .join("") + brush53(dir);
    else
      fx =
        `<rect x="${-dir * 40 - (dir > 0 ? 0 : -0)}" y="-3.2" width="6" height="1.2" rx=".6" fill="#fff" opacity="0">${A53("x", `${dir > 0 ? -44 : 38};${dir > 0 ? -12 : 6}`, 1.8)}${A53("opacity", "0;.9;0", 1.8)}</rect>` +
        [
          [-12, 2, 0],
          [-20, -1, 0.6],
          [-28, 2.5, 1.2],
        ]
          .map(
            ([ox, oy, b]) =>
              `<ellipse cx="${dir * ox}" cy="${oy}" rx="1.1" ry=".8" fill="#8cc3e6">${A53("opacity", "0;.8;0", 1.8, `begin="${b}s"`)}${A53("rx", ".4;1.4", 1.8, `begin="${b}s"`)}</ellipse>`,
          )
          .join("");
    return at(disc53(col, fx), T53("translate", "0 0;.6 0;0 0;-.6 0;0 0", 0.6));
  }
  if (k === "stuck") {
    const puffs = [
      [-1, 0],
      [1, 0.35],
      [-1, 0.7],
      [1, 1.05],
    ]
      .map(
        ([side, b]) =>
          `<circle cx="${side * 7}" cy="2" r="1.2" fill="#c9b9a0" opacity="0">${A53("cx", `${side * 7};${side * 13}`, 1.4, `begin="${b}s"`)}${A53("cy", "2;-1", 1.4, `begin="${b}s"`)}${A53("r", "1;2.6", 1.4, `begin="${b}s"`)}${A53("opacity", "0;.75;0", 1.4, `begin="${b}s"`)}</circle>`,
      )
      .join("");
    return at(
      disc53(col, puffs),
      T53("rotate", "0;-8;8;-8;8;0;0", 1.4, `keyTimes="0;.1;.2;.3;.4;.5;1"`),
    );
  }
  if (k === "home") {
    const notes = [
      ["♪", -4, 0],
      ["♫", 4, 0.9],
      ["♪", 0, 1.8],
    ]
      .map(
        ([c, ox, b]) =>
          `<text x="${ox * 1.6}" y="-9" text-anchor="middle" font-size="12" font-weight="700" fill="${col}" opacity="0">${c}${A53("y", "-9;-28", 2.7, `begin="${b}s"`)}${A53("opacity", "0;.9;0", 2.7, `begin="${b}s"`)}</text>`,
      )
      .join("");
    return at(disc53(col, "", notes), T53("translate", "0 0;0 -.8;0 0", 0.9));
  }
  // On the dock.
  const ring = (c) =>
    `<circle r="11" fill="${c}" opacity=".18">${A53("opacity", ".08;.32;.08", 2.4)}${A53("r", "9.5;11.5;9.5", 2.4)}</circle>`;
  // Charging: little bolts float up from Bingo and fade, the same way the notes do when it heads home.
  const bolt = (c) =>
    [
      [-4, 0],
      [4, 1],
      [0, 2],
    ]
      .map(
        ([ox, b]) =>
          `<g opacity="0"><path transform="translate(${ox * 1.4} 0)" d="M1.3 -5.2-2.6.6h2.4L-1.2 5.2 2.7-.8H.3z" fill="${c}"/>${T53("translate", "0 -10;0 -26", 3, `begin="${b}s"`)}${A53("opacity", "0;.9;0", 3, `begin="${b}s"`)}</g>`,
      )
      .join("");
  if (k === "full")
    return (
      dock53("clean", "#1f8a4c") + at(disc53(col, `<circle r="10" fill="#1f8a4c" opacity=".14"/>`))
    );
  if (k === "dock")
    return (
      dock53("clean", "#d9a520", A53("opacity", "1;.3;1", 1.6)) +
      at(disc53(col, ring("#d9a520"), bolt("#b8860b")))
    );
  if (k === "recharge") {
    // Low battery mid-clean: an almost empty battery filling up slowly, in orange, above Bingo.
    const batt = `<g transform="translate(-7 -17)"><rect width="12" height="6.5" rx="1.4" fill="#fffaf0" stroke="#c76a10" stroke-width="1.4"/><rect x="12.4" y="2" width="1.3" height="2.5" fill="#c76a10"/>
      <rect x="1.4" y="1.4" height="3.7" width="1.6" rx=".6" fill="#c76a10">${A53("width", "1.6;6;1.6", 3)}</rect></g>`;
    return (
      dock53("clean", "#c76a10", A53("opacity", "1;.2;1", 0.8), "#c76a10") +
      at(disc53(col, ring("#e8a35a"), batt))
    );
  }
  if (k === "wash") {
    // Washing its mop on the dock: soap bubbles rising, Bingo jiggling as the pads spin.
    const bub = [
      [-5, 0, 1.1],
      [2, 0.5, 0.8],
      [6, 1, 1.3],
      [-1, 1.5, 0.9],
    ]
      .map(
        ([ox, b, r]) =>
          `<circle cx="${ox}" cy="4" r="${r + 0.3}" fill="none" stroke="#6fb0dc" stroke-width="1.2">${A53("cy", "4;-14", 2, `begin="${b}s"`)}${A53("opacity", "0;1;0", 2, `begin="${b}s"`)}</circle>`,
      )
      .join("");
    return (
      dock53("clean", "#3a8bc0", A53("opacity", "1;.3;1", 1), "#3a8bc0") +
      at(disc53(col, "", bub), T53("translate", "0 0;.5 0;-.5 0;0 0", 0.4))
    );
  }
  if (k === "dry") {
    // Drying the mop: warm air rising off it in soft puffs.
    const puff = [
      [-3, 0],
      [3, 1],
      [0, 2],
    ]
      .map(
        ([ox, b]) =>
          `<circle cx="${ox}" cy="-6" r="2.4" fill="#f0d9a8" opacity="0">${A53("cy", "-6;-20", 3, `begin="${b}s"`)}${A53("r", "1.6;3.6", 3, `begin="${b}s"`)}${A53("opacity", "0;.6;0", 3, `begin="${b}s"`)}</circle>`,
      )
      .join("");
    return dock53("clean", "#3a8bc0", "", "#3a8bc0") + at(disc53(col, "", puff));
  }
  if (k === "bin") {
    // Emptying its bin: dust flying from Bingo up into the dock.
    const { dx, dy, dw } = DOCK45,
      tx = dx + dw / 2 - bx,
      ty = dy + 2 - by;
    const dust = [0, 0.3, 0.6, 0.9, 1.2]
      .map(
        (b) =>
          `<circle r="1.3" fill="#a8997e" opacity="0">${A53("cx", `2;${tx}`, 1.5, `begin="${b}s"`)}${A53("cy", `0;${ty}`, 1.5, `begin="${b}s"`)}${A53("opacity", "0;1;0", 1.5, `begin="${b}s"`)}</circle>`,
      )
      .join("");
    return (
      dock53("clean", "#8a6a10", A53("opacity", "1;.3;1", 0.6), "#b8860b") + at(disc53(col) + dust)
    );
  }
  if (k === "need")
    return dock53("empty", "#c76a10", A53("opacity", "1;.35;1", 2.4), "#c76a10") + at(disc53(col));
  if (k === "dirty")
    return dock53("dirty", "#c76a10", A53("opacity", "1;.35;1", 2.4), "#c76a10") + at(disc53(col));
  return at(disc53(col));
}

export function drawBingoMap(
  k,
  room,
  midRun,
  w,
  h,
  {
    roomP = null,
    done = [],
    queue = [],
    sweep = "lanes",
    clean = "#fdfaf4",
    dirt = "dots",
    glide = null,
  } = {},
) {
  PROG = roomP;
  SWEEP = sweep;
  CLEANF = clean;
  DIRT = dirt;
  GLIDE = roomP != null ? glide : null;
  DONE = new Set(done.map((n) => n.toLowerCase()));
  QUEUE = new Set(queue.map((n) => n.toLowerCase()));
  // Out cleaning, Bingo has to be in one of the plan's rooms to be drawn; if its room isn't on the plan, the default room.
  const out = ["vac", "mop", "stuck", "pause"].includes(k);
  CUR =
    out && !PLAN_ROOMS.some((n) => n.toLowerCase() === String(room).toLowerCase())
      ? C.vacuum.defaultRoom
      : room;
  MID = midRun;
  LANE45 = null;
  const base = map45(MAPK[k], w, h),
    v = "x1";
  // The heading-home trail stays; Bingo, the dock and everything moving are drawn on top.
  const { dx, dy, dh, hx } = DOCK45,
    home =
      k === "home"
        ? (() => {
            const hbx = dx - 44,
              hby = dy + dh / 2,
              tl = Math.min(70, hbx - hx - 6);
            return (
              `<defs><linearGradient id="hm53${w}${h}" x1="0" x2="1"><stop offset="0" stop-color="${COL45.home}" stop-opacity="0"/><stop offset="1" stop-color="${COL45.home}" stop-opacity=".2"/></linearGradient></defs><rect x="${hbx - tl}" y="${hby - 6}" width="${tl}" height="12" rx="6" fill="url(#hm53${w}${h})"/>` +
              dock53()
            );
          })()
        : "";
  // Two layers: the plan, which never moves, and on top of it everything that does (Bingo, the dock, sparkles,
  // trails…). Animating only the top layer means each frame redraws a few shapes, not the whole house.
  const extra = home + actor53(k, v),
    say = SAY53[k] ? bubble53(w, h, SAY53[k]) : "";
  return `${base}<svg class="bx-move" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${FX}${extra}</svg>${say}`;
}
