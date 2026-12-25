// The dashboard is laid out at one size and scaled to fit the screen.

const W = 1472;

const H = 920;
export const getScale = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--s")) || 1;

export function fit() {
  document.documentElement.style.setProperty("--s", Math.min(innerWidth / W, innerHeight / H));
}
