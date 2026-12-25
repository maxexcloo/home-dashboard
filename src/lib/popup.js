// Popups: opening, closing, dragging down to dismiss, and swiping between pages.

import { getScale } from "../kiosk/stage.js";
import { $, buzz } from "./dom.js";
import { icon } from "./icons.js";

let modalCleanup = null;

export function openModal(title, html, { size = "lg", onOpen } = {}) {
  modalCleanup?.();
  modalCleanup = null;
  const m = $("#modal");
  $("#modal-title").textContent = title;
  // Fresh body element each time, so tap handlers from the previous view don't linger.
  const body = $("#modal-body").cloneNode(false);
  $("#modal-body").replaceWith(body);
  body.innerHTML = html;
  m.className = `modal ${size}`;
  m.hidden = false;
  m.querySelector(".modal-box").style.transform = "";
  requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add("open")));
  modalCleanup = onOpen?.($("#modal-body")) ?? null;
  buzz();
}

export function closeModal() {
  const m = $("#modal");
  if (m.hidden || !m.classList.contains("open")) return;
  modalCleanup?.();
  modalCleanup = null;
  m.classList.remove("open");
  m.querySelector(".modal-box").style.transform = "";
  setTimeout(() => {
    if (m.classList.contains("open")) return;
    $("#modal-body")
      .querySelectorAll("img")
      .forEach((img) => img.removeAttribute("src")); // stops streams
    $("#modal-body").innerHTML = "";
    m.hidden = true;
  }, 300);
}

// Drag the sheet header down to dismiss.
export function enableSheetDrag() {
  const m = $("#modal");
  const head = m.querySelector(".modal-h");
  const box = m.querySelector(".modal-box");
  let y0 = null;
  head.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    y0 = e.clientY;
    head.setPointerCapture(e.pointerId);
    m.classList.add("dragging");
  });
  head.addEventListener("pointermove", (e) => {
    if (y0 == null) return;
    const dy = Math.max(0, (e.clientY - y0) / getScale());
    box.style.transform = `translateY(${dy}px)`;
    m.style.background = `rgba(70,50,30,${0.22 * Math.max(0.2, 1 - dy / 500)})`;
  });
  const end = (e) => {
    if (y0 == null) return;
    const dy = (e.clientY - y0) / getScale();
    y0 = null;
    m.classList.remove("dragging");
    m.style.background = "";
    if (dy > 120) closeModal();
    else box.style.transform = "";
  };
  head.addEventListener("pointerup", end);
  head.addEventListener("pointercancel", end);
}

// Left/right paging (arrows, swipe, keyboard) inside a detail view.
export function enablePaging(body, area, count, go) {
  if (count < 2) return () => {};
  body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-step]");
    if (b) go(+b.dataset.step);
  });
  let x0 = null;
  area.addEventListener("pointerdown", (e) => (x0 = e.clientX));
  area.addEventListener("pointerup", (e) => {
    const dx = x0 == null ? 0 : (e.clientX - x0) / getScale();
    x0 = null;
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
  });
  const keys = (e) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };
  addEventListener("keydown", keys);
  return () => removeEventListener("keydown", keys);
}

export const pagerControls = (count, prevLabel, nextLabel) =>
  count > 1
    ? `<button class="nav prev" data-step="-1" aria-label="${prevLabel}">${icon("chevronLeft", 26)}</button>
       <button class="nav next" data-step="1" aria-label="${nextLabel}">${icon("chevronRight", 26)}</button>
       <div class="dots">${"<i></i>".repeat(count)}</div>`
    : "";

export const setDots = (root, i) =>
  root.querySelectorAll(".dots i").forEach((d, j) => d.classList.toggle("on", i === j));
