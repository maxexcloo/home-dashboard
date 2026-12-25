// Bingo's popup.

// Demo floor plan used when there's no Roborock map image (mock mode).

import { provider, useMock } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, buzz, esc } from "../../lib/dom.js";
import { cap } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { openModal } from "../../lib/popup.js";
import { attachStream, camMarkup } from "../cameras/stream.js";
import { sendToBingo, VAC_GROUP, vacButtons, vacPending, vacState } from "./state.js";

const ROOMS = [
  ["Living Room", 20, 20, 330, 230],
  ["Kitchen", 350, 20, 250, 150],
  ["Bedroom", 350, 170, 250, 230],
  ["Bathroom", 20, 250, 140, 150],
  ["Study", 160, 250, 190, 150],
];

const ZIGZAG = "M60 70 H310 V105 H60 V140 H310 V175 H60 V210 H310";

function floorPlan(s) {
  return `<svg class="floor" viewBox="0 0 620 420" width="760">
    ${ROOMS.map(([name, x, y, w, h]) => `<rect class="room-shape ${name === s.room ? "cur" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/><text x="${x + 16}" y="${y + h - 16}">${name}</text>`).join("")}
    <path class="plan" d="${ZIGZAG}"/>
    <path class="done" d="${ZIGZAG}" pathLength="100" style="stroke-dasharray:${s.progress ?? 0} 100"/>
    <g transform="translate(40 40)"><rect x="-14" y="-8" width="28" height="16" rx="4" fill="#d9741f"/></g>
    <g class="robot"><circle r="15" fill="#fff" stroke="#257dd6" stroke-width="4"/><circle r="5" fill="#257dd6"/></g>
  </svg>`;
}

function placeRobot(svg, s) {
  const path = svg.querySelector(".plan");
  const robot = svg.querySelector(".robot");
  if (!path || !robot) return;
  let x = 40;
  let y = 62;
  if (s.group === "clean" || s.group === "pause") {
    const p = path.getPointAtLength((path.getTotalLength() * (s.progress ?? 0)) / 100);
    x = p.x;
    y = p.y;
  }
  if (!robot.dataset.placed) {
    // First placement snaps into position; later moves glide.
    robot.dataset.placed = "1";
    robot.style.transition = "none";
    requestAnimationFrame(() => (robot.style.transition = ""));
  }
  robot.style.transform = `translate(${x}px, ${y}px)`;
}

export function renderVacDetail() {
  const facts = $("#vac-facts");
  if (!facts) return;
  const s = vacState();
  const [col] = VAC_GROUP[s.group];
  facts.innerHTML = `
    <div class="tile fact"><div class="sub">Status</div><b class="${col}" style="color:rgb(var(--c))">${esc(s.label)}</b><span>${esc(s.group === "clean" ? s.mode : "")}</span></div>
    <div class="tile fact"><div class="sub">Room</div><b>${esc(s.room)}</b></div>
    <div class="tile fact"><div class="sub">Battery</div><b>${s.battery != null ? Math.round(s.battery) + "%" : "—"}</b><div class="bar"><i style="width:${s.battery ?? 0}%"></i></div></div>
    <div class="tile fact"><div class="sub">Progress</div><b>${s.progress != null ? Math.round(s.progress) + "%" : "—"}</b><div class="bar"><i style="width:${s.progress ?? 0}%"></i></div></div>
    <div class="tile fact"><div class="sub">Cleaned</div><b>${s.area != null ? s.area.toFixed(1) + " m²" : "—"}</b><span>${s.time != null ? Math.round(s.time) + " min" : ""}</span></div>
    <div class="tile fact"><div class="sub">Mop</div><b>${s.mop == null ? "—" : s.mop === "off" ? "Off" : cap(s.mop)}</b></div>`;
  $("#vac-ctl").innerHTML = vacButtons(s, true);

  const mapEl = $("#vac-map-body");
  const url = provider.imageUrl(C.vacuum.map);
  if (url) {
    // Roborock map image: only swap the src when HA publishes a new version.
    let img = mapEl.querySelector("img");
    if (!img) mapEl.innerHTML = `<img alt="${esc(C.vacuum.name)} map">`;
    img = mapEl.querySelector("img");
    if (img.getAttribute("src") !== url) img.src = url;
  } else if (useMock || provider.status === "sample") {
    if (!mapEl.querySelector(".floor")) mapEl.innerHTML = floorPlan(s);
    else {
      mapEl
        .querySelectorAll(".room-shape")
        .forEach((r, i) => r.classList.toggle("cur", ROOMS[i][0] === s.room));
      mapEl.querySelector(".done").style.strokeDasharray = `${s.progress ?? 0} 100`;
    }
    placeRobot(mapEl.querySelector("svg"), s);
  } else {
    mapEl.innerHTML = `<div class="empty">No map yet — set <code>vacuum.map</code> to Bingo's Roborock map image entity.</div>`;
  }
}

function openVacuum() {
  const cam = C.vacuum.camera;
  openModal(
    `${C.vacuum.name ?? "Vacuum"}`,
    `<div class="vac-detail">
      <div class="tile vac-map"><span class="sub">House map</span><div id="vac-map-body" style="display:contents"></div></div>
      <div class="vac-side">
        <div class="tile vac-cam">${
          cam
            ? camMarkup({ name: `${C.vacuum.name} camera`, entity: cam, tint: "blue" })
            : `<div class="nocam">${icon("videoOff", 26)}<b>Camera not available</b>Roborock's camera isn't exposed through Home Assistant's Roborock integration, so it can't be shown here yet.</div>`
        }</div>
        <div class="facts two" id="vac-facts"></div>
        <div class="vac-btns" id="vac-ctl"></div>
      </div>
    </div>`,
    {
      onOpen: (body) => {
        renderVacDetail();
        if (cam) attachStream(body.querySelector(".vac-cam img"), cam, 1000);
        body.querySelector("#vac-ctl").addEventListener("click", onVacuumTap);
      },
    },
  );
}

// A tap on one of Bingo's buttons, on the card or in the popup.
export function onVacuumTap(e) {
  if (e.target.closest("[data-act=details]")) return openVacuum();
  const b = e.target.closest("[data-svc]");
  if (!b || b.disabled || vacPending) return;
  buzz();
  sendToBingo(b.dataset.svc);
}
