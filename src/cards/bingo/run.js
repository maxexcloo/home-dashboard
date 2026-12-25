// Bingo's current or last run, on the map on its card (drawn by map.js).

// The run, for the map, read from Home Assistant's history (so it's right whenever and wherever the dashboard is
// opened): the latest run began when Bingo's status last went from resting (charging, docked…) to cleaning, and
// ended when it next rested; every room it spent at least 3 minutes in is done (a quick pass doesn't count). After
// the run, until the next one, the rooms it cleaned keep their tick and the others stay dusty.
// How far through the room it's in now is estimated from how long it has been there, against a sixth of the
// run's expected length (Bingo knows six rooms).

import { provider } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $ } from "../../lib/dom.js";
import { HOUR, MIN } from "../../lib/format.js";
import { onWake, resting } from "../../lib/ticker.js";
import { drawBingoMap, PLAN_ROOMS } from "./map.js";
import { VAC_STATUS, vacState } from "./state.js";

const RUN_STATES = ["vac", "mop", "both", "pause", "stuck", "wash", "recharge"];
let bxHist = { at: 0, key: "", start: null, visits: [] };

export async function refreshBxHist() {
  const v = C.vacuum,
    s = vacState(),
    key = `${s.raw}|${s.room}`;
  if (!provider.fetchStateHistory || (bxHist.key === key && Date.now() - bxHist.at < MIN)) return;
  bxHist.at = Date.now();
  bxHist.key = key;
  const h = await provider
    .fetchStateHistory([v.status, v.room], new Date(Date.now() - 48 * HOUR))
    .catch(() => null);
  if (!h) return;
  const group = (x) => (VAC_STATUS[x] ?? [])[1];
  let start = null,
    end = null,
    docked = true;
  for (const p of h[v.status] ?? []) {
    if (group(p.s) === "clean" && docked) {
      start = p.t;
      end = null;
    }
    if (group(p.s) === "rest") {
      if (!docked && start != null && end == null) end = p.t;
      docked = true;
    } else if (group(p.s) === "clean") docked = false;
  }
  const rooms = h[v.room] ?? [],
    before = rooms.filter((p) => p.t <= start).at(-1);
  const visits =
    start == null
      ? []
      : [
          ...(before ? [{ t: start, room: before.s }] : []),
          ...rooms
            .filter((p) => p.t > start && (end == null || p.t < end))
            .map((p) => ({ t: p.t, room: p.s })),
        ];
  bxHist = { ...bxHist, start, end, visits };
  drawBxMap();
}

function bxRun(s, k, mid) {
  const out = RUN_STATES.includes(k) || ((k === "need" || k === "dirty") && mid);
  if (bxHist.start == null) return null;
  const { visits, end } = bxHist,
    now = Date.now(),
    spent = {},
    plan = PLAN_ROOMS.map((n) => n.toLowerCase());
  visits.forEach(
    (v, i) => (spent[v.room] = (spent[v.room] ?? 0) + ((visits[i + 1]?.t ?? end ?? now) - v.t)),
  );
  if (!out) {
    // Back home or on the dock: the last run's rooms are done, the rest still dusty.
    const cleaned = Object.keys(spent)
      .filter((r) => spent[r] >= 3 * MIN)
      .map((r) => r.toLowerCase());
    return {
      done: PLAN_ROOMS.filter((n) => cleaned.includes(n.toLowerCase())),
      queue: PLAN_ROOMS.filter((n) => !cleaned.includes(n.toLowerCase())),
    };
  }
  const room = s.room;
  const done = Object.keys(spent).filter((r) => r !== room && spent[r] >= 3 * MIN);
  const entered = visits.filter((v) => v.room === room).at(-1)?.t ?? bxHist.start;
  const total = s.time > 0 && s.progress > 3 ? (s.time * 100) / s.progress : 90; // minutes the whole run should take
  const at = (t) => Math.max(0, Math.min(0.95, (t - entered) / MIN / (total / 6)));
  const roomP = room ? at(now) : null;
  const queue = PLAN_ROOMS.filter(
    (n) =>
      n.toLowerCase() !== String(room).toLowerCase() &&
      !done.some((d) => d.toLowerCase() === n.toLowerCase()),
  );
  // Where it'll be when the map next redraws, so it glides there steadily in the meantime.
  return {
    roomP,
    glide: room ? { to: at(now + BX_STEP), secs: BX_STEP / 1000 } : null,
    done: done.filter((d) => plan.includes(d.toLowerCase())),
    queue,
  };
}

// Draw the map at the size its box has on the dashboard, and only when what it shows changes (redrawing restarts
// its animations). Cleaned floor is cream and a finished room gets a green tick; floor still to do has a fine dust. During a run it also redraws
// every BX_STEP, picking up from where Bingo has glided to.
const BX_STEP = 20000;

export function drawBxMap(step = false) {
  if (step && resting) return;
  const el = $("#vacuum .bx-map");
  if (!el || !el.clientWidth) return;
  const { k, room, mid } = el.dataset,
    w = el.clientWidth,
    h = el.clientHeight,
    run = bxRun(vacState(), k, !!mid);
  const sig = [k, room, mid, w, h, JSON.stringify(run && [run.done, run.queue])].join("|");
  if (el._sig === sig && !(step && run?.roomP != null)) return;
  el._sig = sig;
  el.innerHTML = drawBingoMap(k === "both" ? "mop" : k, room, !!mid, w, h, {
    clean: "#fdfaf4",
    ...(run ?? {}),
  });
}

setInterval(() => drawBxMap(true), BX_STEP);
addEventListener("resize", () => drawBxMap());
onWake(() => drawBxMap(true));
