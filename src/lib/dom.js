// Small helpers for reading and writing the page.

export const $ = (s) => document.querySelector(s);

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export const buzz = () => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(8);

// Only touch the DOM when markup actually changed, so a tap is never lost to a needless re-render.
export function setHTML(el, html) {
  if (el._html === html) return false;
  el._html = html;
  el.innerHTML = html;
  return true;
}
