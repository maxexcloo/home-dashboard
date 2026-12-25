// The short message that slides up from the bottom ("Bingo is starting").

import { $, esc } from "./dom.js";
import { icon } from "./icons.js";

let toastTimer;

export function toast(msg, ok = true) {
  const el = $("#toast");
  el.innerHTML = `${icon(ok ? "check" : "alert", 16)}${esc(msg)}`;
  el.className = `toast show ${ok ? "" : "err"}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
