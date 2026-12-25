// The cameras card.

// On the card, each camera's picture with its name top left and the live time top right.

import { st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, esc } from "../../lib/dom.js";
import { homeTz, timeParts } from "../../lib/format.js";
import { camIndex, openCamera } from "./camera-popup.js";
import { attachStream } from "./stream.js";

function monitorMarkup(cam, i) {
  return `<div class="mon tap" data-i="${i}">
    <div class="scr"><img alt="" hidden><span class="chip-l">${esc(cam.name)}</span><span class="chip-r ts"></span></div>
  </div>`;
}

export function buildCameras() {
  const el = $("#cameras");
  el.innerHTML = C.cameras.map(monitorMarkup).join("");
  el.addEventListener("click", (e) => {
    const c = e.target.closest(".mon");
    if (c) openCamera(+c.dataset.i);
  });
}

// HA reports "idle" for a camera that's simply on and not recording.
const CAM_STATE = { recording: "REC", streaming: "LIVE", idle: "LIVE", unavailable: "OFFLINE" };

export function renderCameras() {
  let offline = 0;
  document.querySelectorAll(".mon[data-i], .cam-view .cam").forEach((el) => {
    const cam = C.cameras[+(el.dataset.i ?? camIndex)];
    const s = st(cam.entity);
    const down = !s || s.state === "unavailable";
    if (el.dataset.i != null && down) offline++;
    el.classList.toggle("off", down);
    const rec = el.querySelector(".rec");
    if (rec) rec.textContent = CAM_STATE[s?.state] ?? "LIVE";
    const img = el.querySelector("img");
    // Full-screen views refresh every second; the small tiles every 3 seconds.
    const full = !!el.closest(".cam-view");
    if (!img.dataset.live && attachStream(img, cam.entity, full ? 1000 : 3000, !full))
      img.dataset.live = "1";
  });
  const pill = $("#cam-status");
  // Only worth saying when a camera's down; a working one shows for itself.
  pill.hidden = !offline;
  pill.textContent = `${offline} offline`;
  tickCameraTimestamps();
}

const monitorClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: homeTz,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function tickCameraTimestamps() {
  const { time, ampm } = timeParts(new Date(), homeTz, true);
  document.querySelectorAll(".cam .ts").forEach((el) => (el.textContent = `${time} ${ampm}`));
  const clock = monitorClock.format(new Date());
  document.querySelectorAll(".mon .ts").forEach((el) => (el.textContent = clock));
}
