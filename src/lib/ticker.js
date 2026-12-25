// One slow clock for everything that moves all the time.
//
// The dashboard is full of small looping animations (sun rays, stars, water, the ferry bobbing, Bingo's map).
// Left alone, the browser redraws all of them 60 times a second, which a wall tablet can't keep up with. They're
// pixel art, so ten steps a second looks the same: this pauses each looping animation and moves them all on
// together, once per step. Between steps the browser has nothing to do. One-off animations (the clock's flaps, a
// popup opening) are left to run smoothly.
//
// CSS animations are found on their own: write them as usual. Code that moves things itself joins with onTick().

const STEP = 100; // milliseconds between steps

const FIND = 500; // how often to look for newly started animations
const css = new Map(); // looping CSS animation -> when it began, on our clock
const smil = new Map(); // <svg> with <animate> inside -> the same
const listeners = new Set();
const wakers = [];
let found = 0;
export let resting = false; // held still, under the tablet's screensaver

const behindPopup = (el) => {
  const popup = document.querySelector("#modal.open");
  return popup && !popup.contains(el);
};

function find(now) {
  for (const a of document.getAnimations()) {
    if (
      css.has(a) ||
      a.playState !== "running" ||
      a.effect?.getComputedTiming().iterations !== Infinity
    )
      continue;
    css.set(a, now - (a.currentTime ?? 0));
    a.pause();
  }
  document.querySelectorAll("animate, animateTransform").forEach((el) => {
    const svg = el.ownerSVGElement;
    if (smil.has(svg)) return;
    smil.set(svg, now - svg.getCurrentTime() * 1000);
    svg.pauseAnimations();
  });
}

function step() {
  if (resting || document.hidden) return;
  const now = performance.now();
  if (now - found >= FIND) find((found = now));
  for (const [a, began] of css) {
    const el = a.effect?.target;
    // Gone: its element was removed, or its style stopped the animation.
    if (!el?.isConnected || a.playState === "idle") css.delete(a);
    else if (!behindPopup(el)) a.currentTime = now - began;
  }
  for (const [svg, began] of smil) {
    if (!svg.isConnected) smil.delete(svg);
    else if (!behindPopup(svg)) svg.setCurrentTime((now - began) / 1000);
  }
  listeners.forEach((f) => f(now));
}

setInterval(step, STEP);

// Calls f(now) on every step; returns a function that stops it.
export function onTick(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}

// Holds everything still (under the tablet's screensaver), or lets it go again.
export function setResting(on) {
  resting = on;
  if (!on) wakers.forEach((f) => f());
}

// Calls f() when the dashboard wakes up again.
export const onWake = (f) => wakers.push(f);
