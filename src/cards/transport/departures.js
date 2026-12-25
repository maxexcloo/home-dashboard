// Reading departures from the Transport NSW sensors.

import { st, transportSibling } from "../../data/home.js";
import { MIN } from "../../lib/format.js";

function parseDeparture(s) {
  if (!s || s.state === "unavailable" || s.state === "unknown") return null;
  const a = s.attributes ?? {};
  let t = null;
  // Transport NSW trip sensor: state is the (real-time) departure; the delay and line
  // live in sibling sensors. Show the timetabled time and flag the delay separately.
  if (s.entity_id?.endsWith("_departure_from_origin") && /^\d{4}-\d{2}-\d{2}T/.test(s.state)) {
    const delay = parseInt(st(transportSibling(s.entity_id, "_delay"))?.state) || 0;
    const line = st(transportSibling(s.entity_id, "_first_leg_line_name_short"))?.state;
    const arrive = Date.parse(st(transportSibling(s.entity_id, "_arrival_at_destination"))?.state);
    const poll = st(transportSibling(s.entity_id, "_poll_status"))?.state;
    // Where the feed's trip ends (from the sensor's name): "…_to_hornsby_station_trip_1…" -> "Hornsby".
    const end = (/_to_(.+?)_trip_\d/.exec(s.entity_id)?.[1] ?? "")
      .replace(/_(station|wharf)$/, "")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      t: Date.parse(s.state) - delay * MIN,
      delay,
      destination: line && line !== "unknown" ? line : "",
      arrive: Number.isFinite(arrive) ? arrive : null,
      live: poll == null || poll === "Active",
      end,
    };
  }
  if (a.departure_time) {
    const hm = /^(\d{1,2}):(\d{2})/.exec(a.departure_time);
    t =
      hm && !a.departure_time.includes("T")
        ? new Date().setHours(+hm[1], +hm[2], 0, 0)
        : Date.parse(a.departure_time);
  } else if (Number.isFinite(parseFloat(a.due ?? s.state))) {
    t = Date.parse(s.last_updated) + parseFloat(a.due ?? s.state) * MIN;
  }
  if (!Number.isFinite(t)) return null;
  return { t, delay: parseInt(a.delay) || 0, destination: a.destination ?? "" };
}

export const departuresOf = (g) =>
  g.entities
    .map((id) => parseDeparture(st(id)))
    .filter(Boolean)
    .sort((a, b) => a.t - b.t);

export const leaves = (d) => d.t + d.delay * MIN;
