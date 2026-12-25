// The transport card: trains above, ferries below (the scenes are in scene.js).

// The card: train on top, ferry below, each a little scene with the home stop in the middle, a destination
// sign and timetable for each direction, and the next services coming and going (scene.js).
// Tapping opens the full list.

import { applyTheme } from "../../header/theme.js";
import { C } from "../../lib/config.js";
import { $ } from "../../lib/dom.js";
import { MIN } from "../../lib/format.js";
import { homeSky } from "../weather/conditions.js";
import { departuresOf, leaves } from "./departures.js";
import { renderScene } from "./scene.js";

export function renderTransport() {
  const now = Date.now();
  const sky = homeSky(now);
  $("#transport").className =
    `transport tall tod-${sky.tod}${sky.lit ? " lit" : ""}${sky.rain ? " rain" : ""}`;
  // The whole dashboard goes dark at the same time the lights come on.
  applyTheme(sky.lit);
  renderScene(
    $("#transport"),
    C.transport.map((g) => ({
      mode: g.title,
      to: g.to,
      heading: g.heading,
      amberUnderMins: g.amberUnderMins,
      blinkUnderMins: g.blinkUnderMins,
      // By actual departure (delay included); a service that left in the last few minutes stays, so it
      // can be seen pulling away.
      deps: departuresOf(g)
        .map((d) => ({ at: leaves(d), delay: d.delay, sched: d.t })) // sched: its timetabled time, which a delay doesn't change
        .filter((d) => d.at >= now - 5 * MIN)
        .sort((a, b) => a.at - b.at),
    })),
  );
}
