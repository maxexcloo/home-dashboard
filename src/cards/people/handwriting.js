// The handwriting on the notebook, and the popup to choose it.

// The day is handwritten. Which hand is picked by tapping the "Today" heading, remembered on this screen
// (config `handwriting` is the starting one). Each is sized so a line of it runs about the same width.

import { C } from "../../lib/config.js";
import { $, esc } from "../../lib/dom.js";
import { openModal } from "../../lib/popup.js";

const HANDS = [
  "Sedgwick Ave",
  "Nothing You Could Do",
  "Sedgwick Ave Display",
  "Homemade Apple",
  "La Belle Aurore",
  "Dawning of a New Day",
  "Waiting for the Sunrise",
  "Over the Rainbow",
  "Cedarville Cursive",
  "Zeyada",
  "Sue Ellen Francisco",
  "Gloria Hallelujah",
  "Give You Glory",
  "Loved by the King",
  "The Girl Next Door",
  "Square Peg",
  "Edu NSW ACT Foundation",
  "Edu SA Beginner",
  "Caveat Brush",
  "Just Me Again Down Here",
  "Walter Turncoat",
  "Caveat",
  "Patrick Hand",
  "Kalam",
  "Gaegu",
  "Gamja Flower",
  "Nanum Pen Script",
];

const HAND_KEY = "handwriting";
let hand = C.handwriting ?? HANDS[0];
try {
  hand = localStorage.getItem(HAND_KEY) || hand;
} catch {}
const fontsLoaded = new Set();

function loadFonts(names) {
  const need = names.filter((n) => !fontsLoaded.has(n));
  if (!need.length) return Promise.resolve();
  need.forEach((n) => fontsLoaded.add(n));
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${need.map((n) => `family=${n.replace(/ /g, "+")}`).join("&")}&display=swap`;
  document.head.append(link);
  return new Promise((done) => {
    link.onload = () =>
      Promise.all(need.map((n) => document.fonts.load(`16px '${n}'`))).then(done, done);
    link.onerror = done;
  });
}

// How much to scale a hand so "Brunch with Jess" is about as wide as in Nothing You Could Do (never below 0.85).
function handScale(name) {
  const ctx = (handScale.c ??= document.createElement("canvas").getContext("2d"));
  const w = (f) => {
    ctx.font = `16px ${f}`;
    return ctx.measureText("Brunch with Jess").width;
  };
  return Math.min(
    1.12,
    Math.max(0.85, (w("'Nothing You Could Do', cursive") * 0.74) / w(`'${name}', cursive`)),
  );
}

export function applyHand() {
  loadFonts([hand, "Nothing You Could Do"]).then(() => {
    const card = $(".a-people");
    card.style.setProperty("--hand", `'${hand}', cursive`);
    card.style.setProperty("--hs", handScale(hand).toFixed(3));
  });
}

export function openHands() {
  openModal(
    "Handwriting",
    `<div class="hand-list">${HANDS.map((n) => `<button class="tile hand-opt${n === hand ? " on" : ""}" data-hand="${esc(n)}" style="font-family:'${esc(n)}', cursive">Brunch with Jess<small>${esc(n)}</small></button>`).join("")}</div>`,
    {
      size: "md",
      onOpen: (body) => {
        loadFonts(HANDS);
        body.addEventListener("click", (e) => {
          const b = e.target.closest("[data-hand]");
          if (!b) return;
          hand = b.dataset.hand;
          try {
            localStorage.setItem(HAND_KEY, hand);
          } catch {}
          body.querySelectorAll(".hand-opt").forEach((x) => x.classList.toggle("on", x === b));
          applyHand();
        });
      },
    },
  );
}
