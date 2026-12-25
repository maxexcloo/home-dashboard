// What Bingo (the robot vacuum) is doing, and telling it what to do.

// Status values follow the Roborock integration's status sensor; plain vacuum states are the fallback.

import { num, provider, st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { cap } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { redraw } from "../../lib/redraw.js";
import { toast } from "../../lib/toast.js";

export const VAC_STATUS = {
  charging: ["Charging", "rest"],
  charging_complete: ["Fully Charged", "rest"],
  idle: ["Resting", "rest"],
  sleeping: ["Sleeping", "rest"],
  docked: ["Resting", "rest"],
  cleaning: ["Cleaning", "clean"],
  segment_cleaning: ["Cleaning", "clean"],
  zoned_cleaning: ["Zone Cleaning", "clean"],
  spot_cleaning: ["Spot Cleaning", "clean"],
  room_clean: ["Cleaning", "clean"],
  paused: ["Paused", "pause"],
  returning_home: ["Heading Home", "return"],
  returning: ["Heading Home", "return"],
  docking: ["Docking", "return"],
  washing_the_mop: ["Washing Mop", "dock"],
  drying_the_mop: ["Drying Mop", "dock"],
  emptying_the_bin: ["Emptying Bin", "dock"],
  error: ["Stuck", "error"],
  charging_problem: ["Charging Problem", "error"],
  unavailable: ["Offline", "error"],
};

export const VAC_GROUP = {
  clean: ["c-green", "Cleaning"],
  rest: ["c-blue", "Resting"],
  pause: ["c-amber", "Paused"],
  return: ["c-purple", "Heading Home"],
  dock: ["c-teal", "At the Dock"],
  error: ["c-red", "Stuck"],
};

export function vacState() {
  const v = C.vacuum;
  const ent = st(v.entity);
  const raw = st(v.status)?.state ?? ent?.state ?? "unavailable";
  const [label, group] = VAC_STATUS[raw] ?? [
    cap(raw),
    ent?.state === "cleaning" ? "clean" : "rest",
  ];
  const mop = st(v.mopMode)?.state;
  const mode = mop == null ? "Cleaning" : mop === "off" ? "Vacuuming" : "Vacuuming & mopping";
  return {
    raw,
    label,
    group,
    mode,
    mop,
    room: st(v.room)?.state || v.defaultRoom,
    battery: num(v.battery) ?? ent?.attributes?.battery_level ?? null,
    progress: num(v.progress),
    area: num(v.cleanArea),
    time: num(v.cleanTime),
  };
}

export let vacPending = null; // { svc, from, at } while waiting for Bingo to respond

// The pressed button stops waiting once Bingo's status changes, or after 8 seconds.
export function settlePending(s) {
  if (vacPending && (s.raw !== vacPending.from || Date.now() - vacPending.at > 8000))
    vacPending = null;
}

export function vacButtons(s, withLocate = false) {
  const busy = (svc) => (vacPending?.svc === svc ? "pending" : "");
  const toggle =
    s.group === "clean"
      ? `<button class="tile vac-btn primary ${busy("pause")}" data-svc="pause">${icon("pause", 18)}Pause</button>`
      : `<button class="tile vac-btn primary paused ${busy("start")}" data-svc="start">${icon("play", 18)}${s.group === "pause" ? "Resume" : "Start"}</button>`;
  const atDock = s.group === "rest" || s.group === "dock" || s.group === "return";
  return `${toggle}
    <button class="tile vac-btn ${busy("return_to_base")}" data-svc="return_to_base" ${atDock ? "disabled" : ""}>${icon("home", 17)}Dock</button>
    ${withLocate ? `<button class="tile vac-btn" data-svc="locate">${icon("bell", 17)}Find</button>` : `<button class="tile vac-btn" data-act="details">${icon("map", 17)}Map</button>`}`;
}

const VAC_TOAST = {
  start: "starting",
  pause: "paused",
  return_to_base: "heading back to the dock",
  locate: "is beeping — follow the sound",
};

// Send Bingo a command (a Home Assistant vacuum service), showing the button as pressed until it answers.
export function sendToBingo(svc) {
  if (vacPending) return;
  if (svc !== "locate") vacPending = { svc, from: vacState().raw, at: Date.now() };
  redraw("bingo");
  provider
    .callService("vacuum", svc, { entity_id: C.vacuum.entity })
    .then(() => toast(`${C.vacuum.name} ${VAC_TOAST[svc]}`))
    .catch(() => {
      vacPending = null;
      redraw("bingo");
      toast(`Couldn't reach ${C.vacuum.name}`, false);
    });
}
