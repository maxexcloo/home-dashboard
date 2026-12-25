// Camera pictures that keep themselves up to date.

import { provider } from "../../data/home.js";
import { esc } from "../../lib/dom.js";
import { resting } from "../../lib/ticker.js";

export function camMarkup(cam, extra = "") {
  return `<div class="cam c-${cam.tint ?? "blue"} ${extra}">
    <img alt="" hidden>
    <div class="ov name">${esc(cam.name)}</div>
    <div class="ov rec">REC</div>
    <div class="ov ts"></div>
  </div>`;
}

// Live view as a stream of snapshots (`every` ms apart). Each frame loads off-screen
// first and is swapped in when ready, so the picture never flickers; the loop stops
// once the image leaves the page.
// Snapshots refresh every few seconds. A small tile asks Home Assistant for a picture its own size (a 640px
// picture is about 40 KB, a full 2560px one 250 KB), which saves the tablet's Wi-Fi and battery; full-screen views
// get the full picture.
export function attachStream(img, entity, every = 3000, fitTile = false) {
  if (!img || !provider.cameraUrl(entity)) return false;
  clearTimeout(img._frame);
  const tick = () => {
    if (!img.isConnected) return;
    if (resting) return void (img._frame = setTimeout(tick, 2000)); // nothing to see under the screensaver
    const url = provider.cameraUrl(entity);
    if (!url) return void (img._frame = setTimeout(tick, every));
    const next = new Image();
    next.onload = () => {
      if (!img.isConnected) return;
      img.src = next.src;
      img.hidden = false;
      img._frame = setTimeout(tick, every);
    };
    next.onerror = () => (img._frame = setTimeout(tick, Math.max(every, 10000)));
    const w = fitTile
      ? Math.ceil(((img.parentElement?.clientWidth || 320) * (devicePixelRatio || 1)) / 160) * 160
      : 0;
    next.src = `${url}${w ? `&width=${w}` : ""}&_=${Date.now()}`;
  };
  tick();
  return true;
}
