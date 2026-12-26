// Everyone's calendar events, and the shape of each person's day.

import { provider } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { clock24, DAY, startOfDay } from "../../lib/format.js";
import { redraw } from "../../lib/redraw.js";

export let events = [];
export const calInfo = Object.fromEntries(C.calendars.map((c) => [c.entity, c]));

export async function refreshEvents() {
  // Today and tomorrow: tomorrow's first plans show at the bottom of each page.
  const start = new Date(startOfDay());
  const end = new Date(+start + 2 * DAY);
  try {
    events = (
      await provider.fetchCalendarEvents(
        C.calendars.map((c) => c.entity),
        start,
        end,
      )
    ).sort((a, b) => b.allDay - a.allDay || a.start - b.start);
    redraw("people");
  } catch {}
}

// Events from calendars tagged with this person (see `person` in config calendars).
export const calPeople = (info) => [].concat(info?.person ?? []);

const onDay = (e, day) => e.start < day + DAY && e.end > day;
const plansOf = (p, day) =>
  events.filter((e) => calPeople(calInfo[e.calendar]).includes(p.name) && onDay(e, day));

// Timed plans go in the hour rows; all-day ones (a festival, a trip) sit on the date heading.
export const personEvents = (p, day = startOfDay()) => plansOf(p, day).filter((e) => !e.allDay);

export const allDayOf = (p, day = startOfDay()) => plansOf(p, day).filter((e) => e.allDay);
export const sharedFor = (e, p) => (calInfo[e.calendar]?.tag ?? p.name) !== p.name;
export const whenOf = (e) => (e.allDay ? "All Day" : clock24(e.start));

// The day as blocks running down, 9am to 10pm (wider when something falls outside),
// the same scale for both so the columns line up.
export function dayRange() {
  const all = C.people.flatMap((p) => personEvents(p));
  const h = (t) => new Date(t).getHours() + new Date(t).getMinutes() / 60;
  const from = Math.min(9, ...all.map((e) => Math.floor(h(Math.max(e.start, startOfDay())))));
  const to = Math.max(
    22,
    ...all.map((e) => Math.ceil(e.end >= startOfDay() + DAY ? 24 : h(e.end))),
  );
  return [from, to];
}

export const tomorrowOf = (p) => {
  const day = startOfDay() + DAY;
  return [...allDayOf(p, day), ...personEvents(p, day).filter((e) => e.start >= day)];
};

// Nothing left today: the rest of the page is free for tomorrow.
export const dayDone = (p) => !personEvents(p).some((e) => e.end > Date.now());
