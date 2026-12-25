// Public holidays in New South Wales.

// NSW public holidays, by the rules in the Public Holidays Act 2010: New Year's Day and Australia Day
// move to the Monday when they fall on a weekend; Christmas and Boxing Day get the next weekdays
// instead; Anzac Day stays put. (The August Bank Holiday is for banks only, so it isn't here.)
// ?holiday=Name in the address pretends today is one, to see how it looks.

import { params } from "../../lib/config.js";
import { DAY } from "../../lib/format.js";

const PRETEND_HOLIDAY = params.get("holiday");

function nswHolidays(year) {
  const d = (m, day) => new Date(year, m - 1, day);
  const nthMonday = (m, n) => {
    const first = d(m, 1);
    return d(m, 1 + ((8 - first.getDay()) % 7) + (n - 1) * 7);
  };
  const toMonday = (date) =>
    date.getDay() === 6
      ? new Date(+date + 2 * DAY)
      : date.getDay() === 0
        ? new Date(+date + DAY)
        : date;
  // Easter Sunday (the anonymous Gregorian algorithm).
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100,
    dd = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - dd - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = d(Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  const plus = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
  const xmas = d(12, 25),
    xd = xmas.getDay();
  // Christmas on Saturday: Monday and Tuesday. On Sunday: Boxing Day Monday, Christmas Tuesday. On Friday: Boxing Day Monday.
  const xmasExtra =
    xd === 6
      ? [
          [plus(xmas, 2), "Christmas Day"],
          [plus(xmas, 3), "Boxing Day"],
        ]
      : xd === 0
        ? [[plus(xmas, 2), "Christmas Day"]]
        : xd === 5
          ? [[plus(xmas, 3), "Boxing Day"]]
          : [];
  return [
    [d(1, 1), "New Year’s Day"],
    [toMonday(d(1, 1)), "New Year’s Day"],
    [d(1, 26), "Australia Day"],
    [toMonday(d(1, 26)), "Australia Day"],
    [plus(easter, -2), "Good Friday"],
    [plus(easter, -1), "Easter Saturday"],
    [easter, "Easter Sunday"],
    [plus(easter, 1), "Easter Monday"],
    [d(4, 25), "Anzac Day"],
    [nthMonday(6, 2), "King’s Birthday"],
    [nthMonday(10, 1), "Labour Day"],
    [xmas, "Christmas Day"],
    [d(12, 26), "Boxing Day"],
    ...xmasExtra,
  ];
}

export function holidayOn(date) {
  if (PRETEND_HOLIDAY) return PRETEND_HOLIDAY;
  const key = date.toDateString();
  return nswHolidays(date.getFullYear()).find(([d]) => d.toDateString() === key)?.[1] ?? null;
}
