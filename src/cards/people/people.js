// The people card: a notebook page each, with their day, tomorrow and reminders.

// A four-segment battery, like a pixel gauge.

import { num, st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { $, esc, setHTML } from "../../lib/dom.js";
import { ago, MIN } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { allDayLine, personDay, tomorrowLine } from "./day.js";
import { holidayOn } from "./holidays.js";
import { LINE_ICON } from "./icons.js";
import { pingedAt } from "./ping.js";
import { dayDone, dayRange } from "./plans.js";
import { pageReminders } from "./reminders.js";
import { avatar, placeOf, seenOf, trackerOf } from "./whereabouts.js";

const segBattery = (pct) =>
  `<span class="seg-bat${pct < 20 ? " low" : ""}">${[1, 2, 3, 4].map((k) => `<i class="${pct >= k * 25 - 12 ? "" : "off"}"></i>`).join("")}</span>`;

// A journal page each on a spiral pad: their tab on top, the profile, today's schedule, their reminders.
export function renderPeople() {
  const range = dayRange();
  // On a public holiday the date goes red, like a holiday on a printed calendar, and names it.
  const holiday = C.holidays ? holidayOn(new Date()) : null;
  const date = `Today · ${new Date().toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}${holiday ? ` · ${esc(holiday)}` : ""}`;
  setHTML(
    $("#people"),
    C.people
      .map((p, i) => {
        const bat = num(p.battery);
        // Just the suburb (or Home): the exact place from the phone's geocoding is often a shop next door.
        const [place, area] = placeOf(p);
        const where = st(trackerOf(p))?.state === "home" ? "Home" : area || place;
        const pinged = Date.now() - (pingedAt[i] ?? 0) < MIN;
        return `<div class="page c-${p.color}"><span class="page-tab">${esc(p.name)}</span>
        <div class="prof tap" data-p="${i}" role="button" aria-label="${esc(p.name)}"><span class="stamp">${avatar(p)}</span>
          <div class="p-loc"><b>${esc(where)}</b>
            <small><span>${ago(seenOf(p))}</span><span>·</span>${bat != null ? `${segBattery(bat)}<span>${Math.round(bat)}%</span>` : "<span>—</span>"}</small></div>
          ${p.notify ? `<button class="jping${pinged ? " sent" : ""}" data-ping="${i}">${icon(pinged ? "check" : "bell", 12)}<span>${pinged ? "Sent" : "Ping"}</span></button>` : ""}</div>
        <div class="sec2${holiday ? " holiday" : ""}" data-hands><span>${LINE_ICON.today}${date}</span>${allDayLine(p)}</div>
        ${personDay(p, range)}
        ${dayDone(p) ? "" : tomorrowLine(p)}
        ${pageReminders(p)}
      </div>`;
      })
      .join(""),
  );
}
