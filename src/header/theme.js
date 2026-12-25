// Day and night mode.

import { homeSky } from "../cards/weather/conditions.js";
import { params } from "../lib/config.js";

const THEME = params.get("theme");

// Light or dark: dark from dusk to dawn at home. Tapping the house in the corner flips it; that choice
// holds (across reloads too) until the next automatic switch at dusk or dawn, and then the dashboard
// follows the sun again. ?theme=dark or light in the address pins it, over both.
const PICK_KEY = "theme-pick";

let themePick = null; // { dark, auto }: what was picked, and what the automatic theme was then
try {
  themePick = JSON.parse(localStorage.getItem(PICK_KEY));
} catch {}

function savePick() {
  try {
    themePick
      ? localStorage.setItem(PICK_KEY, JSON.stringify(themePick))
      : localStorage.removeItem(PICK_KEY);
  } catch {}
}

export function applyTheme(autoDark) {
  if (themePick && themePick.auto !== autoDark) {
    themePick = null;
    savePick();
  }
  const dark = THEME ? THEME === "dark" : themePick ? themePick.dark : autoDark;
  document.documentElement.classList.toggle("dark", dark);
}

export function toggleTheme() {
  const auto = homeSky(Date.now()).lit;
  themePick = { dark: !document.documentElement.classList.contains("dark"), auto };
  savePick();
  applyTheme(auto);
}
