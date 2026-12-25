// Resting under the tablet's screensaver.

// The tablet dims under its screensaver most of the day, and the dashboard behind it doesn't need to move: while
// Home Assistant says the screensaver is on, animations pause, Bingo's map stops redrawing and the cameras stop
// refreshing, which saves the tablet's battery; it all picks up the moment the screensaver goes away. Only on the
// tablet (an Android device showing the copy Home Assistant serves); ?rest=1 forces it, for trying it elsewhere.

import { st } from "../data/home.js";
import { C, params } from "../lib/config.js";
import { resting, setResting } from "../lib/ticker.js";

const onTablet = location.pathname.startsWith("/local/") && /Android/i.test(navigator.userAgent);
const forceRest = params.get("rest") === "1";

export function applyRest() {
  const want = forceRest || (onTablet && st(C.kiosk?.screensaver)?.state === "on");
  if (want === resting) return;
  document.documentElement.classList.toggle("resting", want);
  setResting(want);
}
