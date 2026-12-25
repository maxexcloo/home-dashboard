// The photo card ("on this day") and its popup.

import { C } from "../../lib/config.js";
import { $, buzz, esc } from "../../lib/dom.js";
import { DAY } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { enablePaging, openModal, pagerControls, setDots } from "../../lib/popup.js";

let memories = [];
let memIndex = 0;
const pad2 = (x) => String(x).padStart(2, "0");

// Days between two dates ignoring the year, wrapped to ±182.
function dayOffset(date, now) {
  const d = new Date(now.getFullYear(), +date.slice(5, 7) - 1, +date.slice(8, 10));
  let diff = Math.round((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / DAY);
  if (diff > 182) diff -= 365;
  if (diff < -182) diff += 365;
  return diff;
}

function pickMemories(list) {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const fav = (m) =>
    (m.tags ?? []).some((t) => t.toLowerCase() === (C.memories.favourite ?? "").toLowerCase());
  const past = list.filter((m) => m.date < todayIso);
  const byPref = (a, b) => fav(b) - fav(a) || b.date.localeCompare(a.date);

  const onDay = past.filter((m) => dayOffset(m.date, now) === 0).sort(byPref);
  if (onDay.length) return onDay.map((m) => ({ ...m, kind: "On This Day" }));
  const week = past
    .filter((m) => Math.abs(dayOffset(m.date, now)) <= 7)
    .sort(
      (a, b) => Math.abs(dayOffset(a.date, now)) - Math.abs(dayOffset(b.date, now)) || byPref(a, b),
    );
  if (week.length) return week.slice(0, 6).map((m) => ({ ...m, kind: "This Week" }));
  const favs = past.filter(fav);
  return (favs.length ? favs : past)
    .sort(() => Math.random() - 0.5)
    .slice(0, 6)
    .map((m) => ({ ...m, kind: favs.length ? `With ${C.memories.favourite}` : "Memory" }));
}

export async function loadMemories() {
  const cfg = C.memories;
  if (!cfg?.manifest) return;
  try {
    const list = await (await fetch(cfg.manifest, { cache: "no-store" })).json();
    const base = cfg.manifest.replace(/[^/]*$/, "");
    memories = pickMemories(
      list
        .filter((m) => m.file && /^\d{4}-\d{2}-\d{2}/.test(m.date))
        .map((m) => ({ ...m, url: /^(https?:)?\//.test(m.file) ? m.file : base + m.file })),
    );
  } catch {
    memories = [];
  }
  memIndex = 0;
  renderMemory();
}

function yearsAgo(m) {
  const y = new Date().getFullYear() - +m.date.slice(0, 4);
  return y <= 0 ? "Earlier This Year" : y === 1 ? "1 Year Ago" : `${y} Years Ago`;
}

const memDate = (m) =>
  new Date(m.date + "T12:00:00").toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const memLayer = (m, extra = "") =>
  `<div class="mem-photo ${extra}" style="background-image:url('${encodeURI(m.url)}')"></div>`;

function renderMemory(crossfade = false) {
  const el = $("#memory");
  if (!memories.length) {
    el.innerHTML = `<div class="mem-empty"><div>${icon("image", 30)}No Memories Yet<br><span class="meta">Add photos to ${esc(C.memories?.manifest ?? "memories/memories.json")}</span></div></div>`;
    return;
  }
  const m = memories[memIndex];
  const old = el.querySelector(".mem-photo");
  const overlay = `<div class="mem-shade"></div>
    <div class="mem-cap"><b>${esc(m.caption ?? "")}</b><div class="mem-row"><span>${memDate(m)} · ${yearsAgo(m)}</span>
      ${memories.length > 1 ? `<span class="mem-dots">${memories.map((_, i) => `<i class="${i === memIndex ? "on" : ""}"></i>`).join("")}</span>` : ""}</div></div>`;
  if (crossfade && old) {
    el.querySelectorAll(":scope > :not(.mem-photo)").forEach((x) => x.remove());
    old.insertAdjacentHTML("afterend", memLayer(m, "in") + overlay);
    const next = old.nextElementSibling;
    next.style.opacity = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => (next.style.opacity = 1)));
    setTimeout(() => old.remove(), 900);
  } else {
    el.innerHTML = memLayer(m, "in") + overlay;
  }
}

export function nextMemory() {
  if (memories.length < 2 || document.hidden) return;
  memIndex = (memIndex + 1) % memories.length;
  renderMemory(true);
}

export function openMemory() {
  if (!memories.length) return;
  let i = memIndex;
  const count = memories.length;
  const show = (body, dir = 0) => {
    const m = memories[i];
    $("#modal-title").textContent = `${m.kind} · ${yearsAgo(m)}`;
    body.querySelector(".mem-view").innerHTML =
      `${memLayer(m, dir > 0 ? "in-next" : dir < 0 ? "in-prev" : "")}<div class="mem-shade"></div>
      <div class="mem-cap"><b>${esc(m.caption ?? "")}</b><span>${memDate(m)}${m.tags?.length ? " · " + m.tags.map(esc).join(", ") : ""}</span></div>`;
    setDots(body, i);
  };
  openModal(
    "",
    `<div class="mem-view"></div>${pagerControls(count, "Previous photo", "Next photo")}`,
    {
      onOpen: (body) => {
        show(body);
        return enablePaging(body, body.querySelector(".mem-view"), count, (dir) => {
          i = (i + dir + count) % count;
          buzz();
          show(body, dir);
        });
      },
    },
  );
}
