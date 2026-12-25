// The popups for a person and for one of their events.

import { num } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { esc } from "../../lib/dom.js";
import { ago, duration, shortTime } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { openModal } from "../../lib/popup.js";
import { openMap } from "./map-popup.js";
import { calInfo, calPeople, events, personEvents } from "./plans.js";
import { avatar, placeOf, seenOf, zoneOf } from "./whereabouts.js";

function eventRow(e, i) {
  const now = Date.now();
  const info = calInfo[e.calendar] ?? {};
  const cls = e.allDay ? "" : e.end <= now ? "past" : e.start <= now ? "now" : "";
  const [t, ap] = e.allDay ? ["All day", ""] : shortTime(e.start).split(" ");
  return `<div class="ev ${cls}" data-i="${i}">
    <div class="t">${t}<small>${ap}</small></div><i class="d"></i>
    <div class="tile box tap"><span class="title">${esc(e.summary)}</span>
      ${info.tag ? `<span class="tag c-${info.color ?? "blue"}">${esc(info.tag)}</span>` : ""}
      <span class="dur">${e.allDay ? "" : cls === "now" ? `${duration(e.end - now)} left` : duration(e.end - e.start)}</span></div>
  </div>`;
}

export function openPerson(i) {
  const p = C.people[i];
  const bat = num(p.battery);
  const seen = seenOf(p);
  const [place, area, full] = placeOf(p);
  const [zoneLabel, home] = zoneOf(p);
  const mine = personEvents(p);
  openModal(
    p.name,
    `<div class="detail">
      <div class="detail-top c-${p.color}">
        ${avatar(p, "xl")}
        <div><h3>${esc(place)}</h3><div class="m">${esc(area)}</div></div>
        <button class="tile action right" data-act="map">${icon("map", 16)}Show on map</button>
      </div>
      <div class="facts">
        <div class="tile fact"><div class="sub">iPhone battery</div><b>${bat != null ? Math.round(bat) + "%" : "—"}</b><div class="bar"><i style="width:${bat ?? 0}%;background:${bat != null && bat < 20 ? "#dc3c3c" : "#22a05a"}"></i></div></div>
        <div class="tile fact"><div class="sub">Location updated</div><b>${ago(seen) || "—"}</b><span>${seen ? shortTime(seen) : ""}</span></div>
        <div class="tile fact"><div class="sub">Status</div><b>${esc(zoneLabel || "Unknown")}</b><span>${home ? "At home" : ""}</span></div>
      </div>
      ${full ? `<div class="tile desc">${icon("mapPin", 16)} ${esc(full)}</div>` : ""}
      <div class="sub">${esc(p.name)}'s day</div>
      <div class="schedule">${mine.map((e) => eventRow(e, events.indexOf(e))).join("") || `<div class="empty">Nothing on the calendar today</div>`}</div>
    </div>`,
    {
      size: "md",
      onOpen: (body) =>
        body.addEventListener("click", (ev) => {
          if (ev.target.closest("[data-act=map]")) return openMap(`p${i}`);
          const t = ev.target.closest(".ev");
          if (t) openEvent(events[+t.dataset.i]);
        }),
    },
  );
}

function openEvent(e) {
  const info = calInfo[e.calendar] ?? {};
  const now = Date.now();
  const rel = e.allDay
    ? "All day"
    : e.end <= now
      ? `Ended ${duration(now - e.end)} ago`
      : e.start <= now
        ? `In progress · ${duration(e.end - now)} left`
        : `Starts in ${duration(e.start - now)}`;
  openModal(
    e.summary,
    `<div class="detail">
      <div class="row-actions">${info.tag ? `<span class="pill c-${info.color ?? "blue"}">${esc(info.tag)}${calPeople(info).length ? ` · ${esc(calPeople(info).join(" & "))}` : ""}</span>` : ""}<span class="pill">${rel}</span></div>
      <div class="facts">
        <div class="tile fact"><div class="sub">When</div><b>${e.allDay ? "All day" : `${shortTime(e.start)} – ${shortTime(e.end)}`}</b></div>
        <div class="tile fact"><div class="sub">Duration</div><b>${e.allDay ? "—" : duration(e.end - e.start)}</b></div>
        <div class="tile fact"><div class="sub">Where</div><b>${esc(e.location || "—")}</b></div>
      </div>
      ${e.description ? `<div class="tile desc">${esc(e.description)}</div>` : ""}
    </div>`,
    { size: "md" },
  );
}
