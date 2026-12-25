// Sending someone a ping, and its popup.

// Sends a push notification to someone's iPhone via the HA Companion app's notify service.

import { provider } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { buzz, esc } from "../../lib/dom.js";
import { MIN } from "../../lib/format.js";
import { closeModal, openModal } from "../../lib/popup.js";
import { redraw } from "../../lib/redraw.js";
import { toast } from "../../lib/toast.js";
import { avatar } from "./whereabouts.js";

export const pingedAt = {};

export function openPing(i) {
  const p = C.people[i];
  const messages = C.ping?.messages ?? ["👋 Hey!"];
  openModal(
    `Ping ${p.name}`,
    `<div class="detail">
      <div class="detail-top c-${p.color}">${avatar(p, "xl")}
        <div><h3>Send ${esc(p.name)} a quick note</h3><div class="m">Pops up on ${esc(p.name)}'s iPhone straight away</div></div></div>
      <div class="ping-grid">${messages.map((m, j) => `<button class="tile action" data-m="${j}">${esc(m)}</button>`).join("")}</div>
    </div>`,
    {
      size: "md",
      onOpen: (body) =>
        body.addEventListener("click", (e) => {
          const b = e.target.closest("[data-m]");
          if (b) sendPing(i, messages[+b.dataset.m]);
        }),
    },
  );
}

function sendPing(i, message) {
  const p = C.people[i];
  const [domain, service] = p.notify.split(".");
  buzz();
  closeModal();
  provider
    .callService(domain, service, {
      title: C.ping?.title ?? "Ping",
      message,
      data: { push: { sound: "default" } },
    })
    .then(() => {
      pingedAt[i] = Date.now();
      redraw("people");
      setTimeout(() => redraw("people"), MIN + 500);
      toast(`Pinged ${p.name}: ${message}`);
    })
    .catch(() => toast(`Couldn't ping ${p.name}`, false));
}
