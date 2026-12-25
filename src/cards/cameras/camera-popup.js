// One camera, full size.

import { C } from "../../lib/config.js";
import { $, buzz } from "../../lib/dom.js";
import { enablePaging, openModal, pagerControls, setDots } from "../../lib/popup.js";
import { redraw } from "../../lib/redraw.js";
import { camMarkup } from "./stream.js";

export let camIndex = 0;

function showCamera(dir = 0) {
  const view = $(".cam-view");
  if (!view) return;
  view.querySelectorAll("img").forEach((img) => img.removeAttribute("src"));
  const cam = C.cameras[camIndex];
  $("#modal-title").textContent = cam.name;
  view.innerHTML = camMarkup(cam, dir > 0 ? "in-next" : dir < 0 ? "in-prev" : "");
  setDots($("#modal-body"), camIndex);
  redraw("cameras");
}

export function openCamera(i) {
  camIndex = i;
  const count = C.cameras.length;
  openModal(
    C.cameras[i].name,
    `<div class="cam-view"></div>${pagerControls(count, "Previous camera", "Next camera")}`,
    {
      onOpen: (body) => {
        showCamera();
        return enablePaging(body, body.querySelector(".cam-view"), count, (dir) => {
          camIndex = (camIndex + dir + count) % count;
          buzz();
          showCamera(dir);
        });
      },
    },
  );
}
