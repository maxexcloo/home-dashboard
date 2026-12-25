// A person's day as it's written on their notebook page: the hours, the all-day line and tomorrow.

// The day, handwritten into ruled rows an hour each, the hours down the margin. What's done is crossed out;
// what's on now highlighted in their colour with "Now" circled; things together get a heart; anything over
// an hour has a dashed arrow down to when it ends.

import { esc } from "../../lib/dom.js";
import { HOUR, inTime, startOfDay } from "../../lib/format.js";
import { LINE_ICON } from "./icons.js";
import {
  allDayOf,
  calInfo,
  dayDone,
  personEvents,
  sharedFor,
  tomorrowOf,
  whenOf,
} from "./plans.js";

export function personDay(p, [from, to]) {
  const now = Date.now();
  const hr = (t) => (t - startOfDay()) / HOUR;
  const y = (h) =>
    `${(((Math.min(Math.max(h, from), to) - from) / (to - from)) * 100).toFixed(2)}%`;
  const rows = [];
  for (let h = from; h < to; h++)
    rows.push(
      `<span class="jd-hr${startOfDay() + (h + 1) * HOUR <= now ? " past" : ""}" style="top:${y(h)}">${h}:00</span>`,
    );
  let last = from - 1;
  const items = personEvents(p).map((e) => {
    const kind = e.end <= now ? "done" : e.start <= now ? "now" : "next";
    const info = calInfo[e.calendar] ?? {};
    // A shared calendar (a tag other than this person's name, like "Together") gets a heart.
    const shared = info.tag && info.tag !== p.name;
    // Each thing on the row its hour starts on, or the next free row when two start in the same hour.
    const row = Math.max(Math.floor(hr(e.start)), last + 1);
    last = row;
    const status = kind === "done" ? "Done" : kind === "now" ? "Now" : inTime(e.start - now);
    const len =
      hr(e.end) - hr(e.start) > 1
        ? `<i class="jd-len c-${info.color ?? p.color}${kind === "done" ? " done" : ""}" style="top:${y(hr(e.start))};--len:calc(${y(hr(e.end))} - ${y(hr(e.start))})"></i>`
        : "";
    return `${len}<span class="jd-ev ${kind} c-${info.color ?? p.color}" style="top:${y(row)}"><span class="n">${esc(e.summary)}</span>${shared ? LINE_ICON.heart : ""}<b class="st">${status}</b></span>`;
  });
  const done = dayDone(p);
  return `<div class="jd" style="--row:calc(100% / ${to - from})">${rows.join("")}${items.join("") || (done ? "" : `<span class="jd-empty">Nothing on today</span>`)}${done ? tomorrowNote(p) : ""}</div>`;
}

// Once today's done, tomorrow on a sticky note stuck over the empty rows.
function tomorrowNote(p) {
  const next = tomorrowOf(p);
  const lines = next
    .slice(0, 4)
    .map(
      (e) =>
        `<span class="sn-l${e.allDay ? " all" : ""}">${e.allDay ? "" : `<b>${whenOf(e)}</b>`}<span class="hand">${esc(e.summary)}</span>${sharedFor(e, p) ? LINE_ICON.heart : ""}</span>`,
    )
    .join("");
  return `<div class="sticky"><i class="sn-tape"></i><span class="sn-h">Tomorrow</span>${lines || `<span class="sn-l"><span class="hand quiet">Nothing yet</span></span>`}${next.length > 4 ? `<em>+${next.length - 4} more</em>` : ""}</div>`;
}

// Today's all-day plans, written after the date: the first, and how many more.
export function allDayLine(p) {
  const all = allDayOf(p);
  if (!all.length) return "";
  const [first] = all;
  return `<em class="allday"><span class="hand">${esc(first.summary)}</span>${sharedFor(first, p) ? LINE_ICON.heart : ""}${all.length > 1 ? `<i>+${all.length - 1}</i>` : ""}</em>`;
}

// Tomorrow, briefly: the first thing (and when), and how many more.
export function tomorrowLine(p) {
  const next = tomorrowOf(p);
  if (!next.length)
    return `<div class="tmr"><span class="tmr-l">Tomorrow</span><span class="tmr-n hand quiet">Nothing yet</span></div>`;
  const [first] = next,
    shared = sharedFor(first, p);
  return `<div class="tmr"><span class="tmr-l">Tomorrow</span><span class="tmr-t">${whenOf(first)}</span><span class="tmr-n hand">${esc(first.summary)}</span>${shared ? LINE_ICON.heart : ""}${next.length > 1 ? `<em>+${next.length - 1}</em>` : ""}</div>`;
}
