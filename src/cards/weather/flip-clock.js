// A split-flap clock card.

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Each card has static top/bottom halves; a change drops a flap showing the old top
// half, then lands a flap with the new bottom half, like a Twemco split-flap clock
// (the first card's clocks).

export const flipCard = (cls, extra = "") =>
  `<div class="flip ${cls}"><div class="fh top"><span></span></div><div class="fh bot"><span></span></div>${extra}</div>`;

export function setFlip(card, value, ms = 280) {
  const old = card.dataset.v;
  if (old === value) return;
  card.dataset.v = value;
  const top = card.querySelector(".fh.top:not(.flap) span");
  const bot = card.querySelector(".fh.bot:not(.flap) span");
  top.textContent = value;
  if (old == null || reducedMotion) {
    bot.textContent = value;
    return;
  }
  card.style.setProperty("--fd", `${ms}ms`);
  card.querySelectorAll(".flap").forEach((f) => f.remove());
  card.insertAdjacentHTML(
    "beforeend",
    `<div class="fh top flap"><span>${old}</span></div><div class="fh bot flap"><span>${value}</span></div>`,
  );
  clearTimeout(card._settle);
  card._settle = setTimeout(
    () => {
      bot.textContent = value;
      card.querySelectorAll(".flap").forEach((f) => f.remove());
    },
    ms * 2 + 40,
  );
}
