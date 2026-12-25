// The departures and arrivals popup.

// Transport, in groups to read top down: the station, then the wharf, each a panel; in it, a card per direction;
// in each card, the next service first and big (when it leaves the home stop → when it gets there), then the
// later ones the same way, smaller.

import { C } from "../../lib/config.js";
import { esc } from "../../lib/dom.js";
import { duration, MIN, shortTime } from "../../lib/format.js";
import { openModal } from "../../lib/popup.js";
import { departuresOf, leaves } from "./departures.js";
import { placeSvg } from "./scene.js";

export function openDepartures() {
  const now = Date.now();
  const hm = (ms) => shortTime(ms).replace(" ", "").toLowerCase(); // 1:51pm
  const stateOf = (d) => {
    const left = leaves(d) - now;
    return left < 0
      ? ["Departed", "gone"]
      : d.delay > 0
        ? [`${d.delay} Min Late`, "late"]
        : left < 2 * MIN
          ? ["Boarding", "now"]
          : !d.live
            ? ["Timetabled", "tt"]
            : ["On Time", "ok"];
  };
  const inMins = (d) => {
    const left = leaves(d) - now;
    return left < 0 ? "Gone" : left < MIN ? "Now" : `In ${duration(left)}`;
  };
  const card = (g, kind) => {
    const all = departuresOf(g);
    const rows = all
      .filter((d) => leaves(d) >= now)
      .filter((d, i, list) => list.findIndex((e) => e.t === d.t) === i) // two feeds can list the same service
      .sort((a, b) => leaves(a) - leaves(b));
    const line = all.find((d) => d.destination)?.destination ?? "";
    const trips = rows
      .filter((d) => d.arrive)
      .map((d) => Math.round((d.arrive - leaves(d)) / MIN))
      .sort((a, b) => a - b);
    const end = all.find((d) => d.end)?.end ?? "";
    const place = end && !end.toLowerCase().includes(g.to.toLowerCase()) ? end : g.to; // where the arrival times are for
    const head = `<div class="dc-h"><b>To ${esc(g.to)}</b><span class="db-line ${kind}">${esc(line)}</span>${trips.length ? `<span class="dc-trip">${trips[trips.length >> 1]} min trip</span>` : ""}</div>`;
    const [next, ...later] = rows;
    if (!next) return `<div class="dc">${head}<p class="dc-none">No Departures Right Now</p></div>`;
    const [st, cls] = stateOf(next);
    return `<div class="dc">${head}
      <div class="dc-next ${cls}">
        <span class="dc-lbl">Next · Leaves ${esc(C.home.suburb)}</span><span class="dc-lbl">Arrives ${esc(place)}</span>
        <b class="dc-time">${hm(leaves(next))}</b><b class="dc-time arr">${next.arrive ? hm(next.arrive) : "—"}</b>
        <span class="dc-sub"><b class="dc-in">${inMins(next)}</b>${next.delay > 0 ? ` · was ${hm(next.t)}` : ""}</span><span class="dc-st">${st}</span></div>
      ${
        later.length
          ? `<div class="dc-later"><span class="dc-lbl">Later</span>${later
              .map((d) => {
                const [lst, lcls] = stateOf(d);
                return `<div class="dc-row ${lcls}"><b>${hm(leaves(d))}</b><span class="dc-ra">→ ${d.arrive ? hm(d.arrive) : "—"}</span><span class="dc-rin">${inMins(d)}</span><span class="dc-rst">${lst}</span></div>`;
              })
              .join("")}</div>`
          : ""
      }
    </div>`;
  };
  const panels = ["Train", "Ferry"]
    .map((mode) => {
      const kind = mode.toLowerCase();
      return `<section class="dp ${kind}"><div class="dp-h"><span class="db-art">${placeSvg(mode)}</span><span class="db-name">${esc(C.home.suburb)} ${mode === "Ferry" ? "Wharf" : "Station"}</span><span class="dp-mode">${mode === "Ferry" ? "Ferries" : "Trains"}</span></div>
      <div class="dp-cards">${C.transport
        .filter((g) => g.title === mode)
        .map((g) => card(g, kind))
        .join("")}</div></section>`;
    })
    .join("");
  openModal(
    "Departures & Arrivals",
    `<div class="db">${panels}</div><p class="db-foot">Live times from Transport NSW, as of ${hm(now)}</p>`,
    { size: "wide" },
  );
}
