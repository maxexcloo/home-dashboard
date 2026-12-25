// Where people are: their place, when they were last seen, and their photo.

import { provider, st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { esc } from "../../lib/dom.js";
import { cap } from "../../lib/format.js";

export const trackerOf = (e) => e.person ?? e.entity;

export function placeOf(e) {
  const tracker = st(trackerOf(e));
  if (tracker?.state === "home") return ["Home", C.home?.suburb ?? "", ""];
  const loc = st(e.location);
  if (!loc || loc.state === "unknown" || loc.state === "unavailable") {
    const z = tracker?.state;
    return [z && z !== "not_home" ? cap(z) : z === "not_home" ? "Away" : "Unknown", "", ""];
  }
  const a = loc.attributes ?? {};
  const parts = String(loc.state)
    .split(",")
    .map((s) => s.trim());
  return [a.Name || parts[0], a.Locality || parts[1] || "", loc.state];
}

export const seenOf = (e) => st(e.location)?.last_updated ?? st(trackerOf(e))?.last_updated;

export function coordsOf(e) {
  const a = st(trackerOf(e))?.attributes;
  const lat = parseFloat(a?.latitude);
  const lon = parseFloat(a?.longitude);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null;
}

// Profile photo: `photo` from config, else the picture set on the person in Home Assistant.
// The initial sits underneath, so a missing or broken photo falls back to the letter.
const photoOf = (e) => e.photo || provider.imageUrl(trackerOf(e));

// Photos that failed to load once aren't requested again (the initial shows instead).
const missingPhotos = new Set();

window.photoMissing = (img) => {
  missingPhotos.add(img.getAttribute("src"));
  img.remove();
};

export function avatar(e, cls = "") {
  const src = photoOf(e);
  const img =
    src && !missingPhotos.has(src)
      ? `<img src="${esc(src)}" alt="" onerror="photoMissing(this)">`
      : "";
  return `<span class="avatar ${cls}">${esc(e.name[0])}${img}</span>`;
}

export function zoneOf(p) {
  const zone = st(trackerOf(p))?.state;
  return [
    zone === "home" ? "Home" : zone === "not_home" ? "Away" : zone ? cap(zone) : "",
    zone === "home",
  ];
}
