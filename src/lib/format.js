// Dates, times and numbers as text.

import { C } from "./config.js";

export const MIN = 60000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
export const startOfDay = () => new Date().setHours(0, 0, 0, 0);
export const homeTz = C.cities[0]?.tz;

export function timeParts(date, tz, seconds = false) {
  const s = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
    hour12: true,
  }).format(date);
  const [time, ampm] = s.split(" ");
  return { time, ampm };
}

export const shortTime = (d) =>
  new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export const weekday = (d, tz, style = "short") =>
  new Date(d).toLocaleDateString("en-AU", { timeZone: tz, weekday: style });

export function ago(iso) {
  if (!iso) return "";
  const m = Math.round((Date.now() - Date.parse(iso)) / MIN);
  if (m < 1) return "Just Now";
  if (m < 60) return `${m} Min Ago`;
  if (m < 1440) return `${Math.round(m / 60)} Hr Ago`;
  return `${Math.round(m / 1440)} d Ago`;
}

export function duration(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(m / 60);
  return h && m % 60 ? `${h}h ${m % 60}m` : h ? `${h}h` : `${m}m`;
}

export const cap = (s) =>
  String(s ?? "")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
export const round = (v) => (Number.isFinite(v) ? Math.round(v) : "—");

// How far a time zone is ahead of UTC, in milliseconds.
export const utcOffset = (tz, now) =>
  new Date(now.toLocaleString("en-US", { timeZone: tz })) -
  new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));

// "in 3h 20m", "in 45m".
export const inTime = (ms) => {
  const m = Math.max(1, Math.round(ms / MIN)),
    h = Math.floor(m / 60);
  return `In ${h ? `${h}h ` : ""}${h && !(m % 60) ? "" : `${m % 60}m`}`.trim();
};

export const clock24 = (t) => {
  const d = new Date(t);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
};
