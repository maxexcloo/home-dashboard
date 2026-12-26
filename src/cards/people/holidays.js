// Public holidays, from Home Assistant's Holiday integration.
// ?holiday=Name in the address pretends today is one, to see how it looks.

import { provider } from "../../data/home.js";
import { params } from "../../lib/config.js";
import { DAY, startOfDay } from "../../lib/format.js";
import { redraw } from "../../lib/redraw.js";

const PRETEND_HOLIDAY = params.get("holiday");
let holidays = [];

export async function refreshHolidays() {
  // Tomorrow too, so the date is right from midnight.
  const start = startOfDay();
  try {
    holidays = await provider.fetchHolidays(new Date(start), new Date(start + 2 * DAY));
    redraw("people");
  } catch {}
}

export function holidayToday() {
  if (PRETEND_HOLIDAY) return PRETEND_HOLIDAY;
  const now = Date.now();
  // A weekend holiday's weekday off is named "Boxing Day (observed)".
  return holidays.find((h) => h.start <= now && h.end > now)?.summary.replace(" (observed)", "");
}
