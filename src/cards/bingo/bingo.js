// Bingo's card.

// The broom in front of BINGO in the title, like TRAIN and FERRY.

import { num, st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, esc, setHTML } from "../../lib/dom.js";
import { homeTz, HOUR, MIN } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { renderVacDetail } from "./bingo-popup.js";
import { drawBxMap, refreshBxHist } from "./run.js";
import { settlePending, vacPending, vacState } from "./state.js";

const BROOM = `<svg class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 3 12.5 10.5"/><path d="M9.6 9.6 14.4 14.4"/><path d="M10.2 10.2 4.6 15.8c-1 1-1.6 3.2-1.6 5.2 2 0 4.2-.6 5.2-1.6l5.6-5.6"/><path d="M5.5 18.5 7 20M3.8 16.8l1.6 1.6"/></svg>`;

// Bingo's card, the round 54 "X1 refined" design: the status word, a short line and the battery, and a bar of ticks
// (the battery on the dock, the run's progress when it's out); then the house map, which shows what Bingo is doing
// (drawn by map.js); then two buttons.
// Each state: [word, colour]. The map and the buttons go by the same keys.
const BX_WORD = {
  dock: ["Charging", "#8a6a10"],
  full: ["Charged", "#1f8a4c"],
  vac: ["Vacuuming", "#1f8a4c"],
  mop: ["Mopping", "#3a8bc0"],
  both: ["Cleaning", "#3a8bc0"],
  pause: ["Paused", "#c76a10"],
  need: ["Paused", "#c76a10"],
  dirty: ["Paused", "#c76a10"],
  stuck: ["Stuck", "#c76a10"],
  wash: ["Washing Mop", "#3a8bc0"],
  recharge: ["Recharging", "#8a6a10"],
  home: ["Heading Home", "#1f8a4c"],
  dry: ["Drying Mop", "#3a8bc0"],
  bin: ["Emptying Bin", "#8a6a10"],
};

const bxClock = (d) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: homeTz,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .replace(" ", "")
    .toLowerCase();

// Which of the design's states Bingo is in. A run is "mid-run" while its progress is between 0 and 100.
function bxState(s) {
  const v = C.vacuum,
    err = st(v.dockError)?.state,
    mode = st(v.cleaningMode)?.state;
  const mid = s.progress != null && s.progress > 0 && s.progress < 100;
  // Out of water: the dock's clean water tank is empty; or, out cleaning, Bingo's own tank has run dry. (Docked,
  // Bingo's own tank stays "short" until it refills from the dock when it next sets out, so it isn't asked then.)
  const out = ["clean", "pause", "return", "error"].includes(s.group);
  const noWater =
    err === "water_empty" ||
    st(v.cleanWaterBox)?.state === "on" ||
    (out && st(v.waterShortage)?.state === "on");
  const dirty =
    err === "waste_water_tank_full" ||
    err === "cleaning_tank_full_or_blocked" ||
    st(v.dirtyWaterBox)?.state === "on";
  let k;
  if (s.group === "error") k = "stuck";
  else if (s.group === "return") k = "home";
  else if (s.group === "clean") k = mode === "vacuum" ? "vac" : mode === "mop" ? "mop" : "both";
  else if (s.raw === "washing_the_mop") k = "wash";
  else if (s.raw === "drying_the_mop") k = "dry";
  else if (s.raw === "emptying_the_bin") k = "bin";
  else if (noWater) k = "need";
  else if (dirty) k = "dirty";
  else if (s.group === "pause") k = "pause";
  else if (s.raw === "charging" && mid) k = "recharge";
  else k = s.raw === "charging" && (s.battery ?? 100) < 100 ? "dock" : "full";
  return { k, mid };
}

// The short line under the status: the one thing worth knowing.
function bxLine(k, s) {
  const where = s.room;
  if (k === "vac" || k === "mop" || k === "both") {
    const room = s.room ? `${s.room} · ` : "";
    if (!(s.progress > 3) || !(s.time > 0))
      return s.room ? `${s.room} · Just Started` : "Just Started";
    return `${room}Home Around ${bxClock(Date.now() + ((s.time * (100 - s.progress)) / s.progress) * MIN)}`;
  }
  if (k === "need") return "Waiting for Water";
  if (k === "dirty") return "Dirty Water Full";
  if (k === "stuck") return where ? `Stuck in the ${where}` : "Needs a Hand";
  if (k === "pause") return where ? `Paused in the ${where}` : "Paused";
  if (k === "wash") return "Washing Its Mop";
  if (k === "recharge") return "Back Out When It's Charged";
  if (k === "home") return "On the Way Back";
  if (k === "dry") {
    const h = num(C.vacuum.dryingLeft);
    return h > 0 ? `Mop Dry by ${bxClock(Date.now() + h * HOUR)}` : "Drying Its Mop";
  }
  const end = st(C.vacuum.lastCleanEnd)?.state,
    t = Date.parse(end);
  return isNaN(t) ? "On the Dock" : `Last Clean ${bxClock(t)}`;
}

const bxBattery = (p) =>
  `<svg width="14" height="7" viewBox="0 0 18 9"><rect x="0.5" y="0.5" width="15" height="8" rx="1.5" fill="none" stroke="#a39a90"/><rect x="16" y="3" width="1.5" height="3" fill="#a39a90"/>${[0, 1, 2, 3].map((i) => `<rect x="${2 + i * 3.4}" y="2" width="2.6" height="5" fill="${i < Math.round(p / 25) ? "#8a8178" : "#e2d9cb"}"/>`).join("")}</svg>`;

function bingoCard(s) {
  const { k, mid } = bxState(s);
  // A tank that needs you while Bingo's on the dock after a run: it's charging (or charged), not paused.
  const [word, col] =
    (k === "need" || k === "dirty") && !mid
      ? BX_WORD[s.raw === "charging" && (s.battery ?? 100) < 100 ? "dock" : "full"]
      : BX_WORD[k];
  const busy = (svc) => (vacPending?.svc === svc ? " pending" : "");
  const head = `<div class="bg-h"><span class="bg-title">${BROOM}${esc(C.vacuum.name ?? "Vacuum")}</span></div>`;
  const bat =
    s.battery != null
      ? `<span class="bx-bat">${bxBattery(s.battery)}${Math.round(s.battery)}%</span>`
      : "";
  // On the dock the bar is the battery (its last tick blinks while it charges); out, the run's progress.
  const onDock =
    ["dock", "full", "dry", "bin"].includes(k) || ((k === "need" || k === "dirty") && !mid);
  const p = onDock ? (s.battery ?? 0) : k === "home" ? 100 : (s.progress ?? 0),
    on = Math.round((p / 100) * 20);
  const ticks = Array.from(
    { length: 20 },
    (_, j) =>
      `<i class="${k === "dock" && j === on - 1 ? "now" : ""}" style="${j < on ? `background:${col}` : ""}"></i>`,
  ).join("");
  const key = (cls, svc, ic, label, extra = "") =>
    `<button class="bx-key${cls}${svc ? busy(svc) : ""}" ${svc ? `data-svc="${svc}"` : `data-act="details"`}${extra}>${icon(ic, 13)}${label}</button>`;
  const keys =
    k === "stuck"
      ? key(" go", "start", "play", "Resume") + key("", "locate", "bell", "Beep")
      : k === "pause" || (mid && (k === "need" || k === "dirty"))
        ? key(" go", "start", "play", "Resume") + key("", "return_to_base", "home", "Stop")
        : onDock
          ? key(" go", "start", "play", "Start") + key("", null, "map", "Map")
          : key(" hold", "pause", "pause", "Pause") +
            key("", "return_to_base", "home", "Dock", k === "home" ? " disabled" : "");
  return `${head}
    <div class="bx-panel"><span class="bx-word" style="color:${col}"><i style="background:${col}"></i>${esc(word)}</span>
      <div class="bx-line"><span>${esc(bxLine(k, s))}${bat ? "<i>·</i>" : ""}</span>${bat}</div>
      <div class="bx-ticks">${ticks}</div></div>
    <div class="bx-map" data-act="details" data-k="${k}" data-room="${esc(s.room ?? "")}" data-mid="${mid ? 1 : ""}"></div>
    <div class="bx-keys">${keys}</div>`;
}

export function renderVacuum() {
  const s = vacState();
  settlePending(s);
  setHTML($("#vacuum"), bingoCard(s));
  drawBxMap();
  refreshBxHist();
  return renderVacDetail();
}
