// Starts the dashboard: draws the cards, connects their taps, and redraws each one when its data changes.

// Each card, and what it's drawn from: a change in Home Assistant redraws only the cards that show it.
// The transport card also follows the home city's weather (it rains on the scene).

import { openAirPopup } from "./cards/air/air-popup.js";
import { refreshAirHistory, renderAir } from "./cards/air/air.js";
import { onVacuumTap } from "./cards/bingo/bingo-popup.js";
import { renderVacuum } from "./cards/bingo/bingo.js";
import { buildCameras, renderCameras, tickCameraTimestamps } from "./cards/cameras/cameras.js";
import { applyHand, openHands } from "./cards/people/handwriting.js";
import { openMap } from "./cards/people/map-popup.js";
import { renderPeople } from "./cards/people/people.js";
import { openPerson } from "./cards/people/person-popup.js";
import { openPing } from "./cards/people/ping.js";
import { refreshEvents } from "./cards/people/plans.js";
import { onReminderTap, refreshReminders, remEntities } from "./cards/people/reminders.js";
import { loadMemories, nextMemory, openMemory } from "./cards/photos/photos.js";
import { openDepartures } from "./cards/transport/departures-popup.js";
import { renderTransport } from "./cards/transport/transport.js";
import { refreshForecasts } from "./cards/weather/conditions.js";
import { openForecastPopup } from "./cards/weather/forecast-popup.js";
import { renderToday } from "./cards/weather/weather.js";
import { collectEntityIds, provider, withSiblings } from "./data/home.js";
import { openConnection, renderStatus } from "./header/status.js";
import { toggleTheme } from "./header/theme.js";
import { applyRest } from "./kiosk/resting.js";
import { fit } from "./kiosk/stage.js";
import { C } from "./lib/config.js";
import { $ } from "./lib/dom.js";
import { MIN } from "./lib/format.js";
import { icon } from "./lib/icons.js";
import { closeModal, enableSheetDrag } from "./lib/popup.js";
import { registerCard } from "./lib/redraw.js";
import "./kiosk/update.js";

const CARDS = [
  { name: "weather", render: renderToday, from: C.cities },
  { name: "people", render: renderPeople, from: [C.people, C.friends] },
  { name: "transport", render: renderTransport, from: [C.transport, C.cities[0]] },
  { name: "bingo", render: renderVacuum, from: C.vacuum },
  { name: "air", render: renderAir, from: C.airQuality },
  { name: "cameras", render: renderCameras, from: C.cameras },
].map(({ name, render, from }) => {
  registerCard(name, render);
  return { render, ids: withSiblings(collectEntityIds(from)) };
});

// Redraw the cards that show any of these entities (a Set), or every card without one. Updates that come together
// are drawn together, in the next animation frame, with a timer fallback: some kiosk browsers pause animation
// frames (e.g. screen dimmed), which would freeze the cards.
const waiting = new Set();

function renderCards(changed) {
  const idle = !waiting.size;
  CARDS.forEach(
    (card) => (!changed?.size || [...changed].some((id) => card.ids.has(id))) && waiting.add(card),
  );
  if (!idle || !waiting.size) return;
  const run = () => {
    const cards = [...waiting];
    waiting.clear();
    cards.forEach((card) => card.render());
  };
  requestAnimationFrame(run);
  setTimeout(run, 300);
}

function init() {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    const size = el.classList.contains("brand-icon") ? 22 : el.classList.contains("chip") ? 18 : 15;
    el.innerHTML = icon(el.dataset.icon, size);
  });
  $("#home-name").textContent = C.home?.title ?? "Home";
  $("#home-loc").textContent = C.home?.tagline ?? "";
  fit();
  addEventListener("resize", fit);

  buildCameras();
  enableSheetDrag();
  $("#cities").addEventListener("click", (e) => {
    if (e.target.closest(".cw-col")) openForecastPopup();
  });
  $("#people").addEventListener("click", (e) => {
    const ping = e.target.closest("[data-ping]");
    if (ping) return openPing(+ping.dataset.ping);
    if (e.target.closest("[data-hands]")) return openHands();
    if (e.target.closest(".todo, [data-more]")) return onReminderTap(e);
    const t = e.target.closest("[data-p]");
    if (t) openPerson(+t.dataset.p);
  });
  $("#friends").addEventListener("click", (e) => {
    const t = e.target.closest("[data-f]");
    if (t) openMap(`f${t.dataset.f}`);
  });
  $("#trans-card").addEventListener("click", openDepartures);
  $("#theme-toggle").addEventListener("click", toggleTheme);
  $("#day-night").addEventListener("click", toggleTheme);
  $("#air").addEventListener("click", openAirPopup);
  $("#vacuum").addEventListener("click", onVacuumTap);
  $("#memory").addEventListener("click", openMemory);
  $("#status").addEventListener("click", openConnection);

  $("#modal-close").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", (e) => e.target.id === "modal" && closeModal());
  addEventListener("keydown", (e) => e.key === "Escape" && closeModal());

  provider.on("state", renderCards);
  provider.on("state", applyRest);
  // Re-read the to-do list when its entity changes (its state is the open-item count).
  provider.on(
    "state",
    (ids) => (!ids || remEntities().some((e) => ids.has?.(e))) && refreshReminders(),
  );
  applyHand();
  provider.on("status", (s) => {
    renderStatus(s);
    if (s === "connected" || s === "mock" || s === "sample") {
      refreshEvents();
      refreshReminders();
      refreshForecasts();
      refreshAirHistory(true);
    }
  });

  renderStatus(provider.status);
  renderCards();
  provider.connect();
  loadMemories();

  // The clocks: seconds on the cameras; the rest changes with the minute.
  let minute = null;
  setInterval(() => {
    tickCameraTimestamps();
    const now = Math.floor(Date.now() / MIN);
    if (now === minute) return;
    minute = now;
    renderToday();
    renderPeople();
    renderTransport();
  }, 1000);
  setInterval(nextMemory, (C.memories?.rotateSeconds ?? 30) * 1000);
  setInterval(refreshEvents, 5 * MIN);
  setInterval(refreshReminders, 5 * MIN);
  setInterval(refreshForecasts, 30 * MIN);
  setInterval(refreshAirHistory, 5 * MIN);
  // Re-pick memories after midnight.
  let day = new Date().getDate();
  setInterval(() => {
    if (new Date().getDate() !== day) {
      day = new Date().getDate();
      loadMemories();
    }
  }, 10 * MIN);
}

init();
