// The connection button in the top bar, and its popup.

import { collectEntityIds, provider, st, useMock } from "../data/home.js";
import { C } from "../lib/config.js";
import { $, esc } from "../lib/dom.js";
import { icon } from "../lib/icons.js";
import { closeModal, openModal } from "../lib/popup.js";
import { toast } from "../lib/toast.js";

const STATUS = {
  connected: ["c-green", "wifi", "Connected"],
  connecting: ["c-amber", "wifi", "Connecting…"],
  disconnected: ["c-red", "wifiOff", "Offline"],
  auth_failed: ["c-red", "wifiOff", "Auth Failed"],
  mock: ["c-blue", "wifi", "Demo Data"],
  sample: ["c-amber", "wifi", "Sample Data · Connecting…"],
};

let offlineTimer = null;

export function renderStatus(status) {
  const [cls, ic, label] = STATUS[status] ?? STATUS.disconnected;
  const el = $("#status");
  el.className = `pill ${cls}`;
  el.innerHTML = `${icon(ic, 14)}${label}`;

  // Reload if Home Assistant stays unreachable — clears any wedged WebView state.
  if (status === "connected" || status === "mock") {
    clearTimeout(offlineTimer);
    offlineTimer = null;
  } else if (!offlineTimer) {
    offlineTimer = setTimeout(() => location.reload(), C.reloadAfterOfflineMs);
  }
}

export function openConnection() {
  const ids = [...collectEntityIds(C)].filter((id) => !id.startsWith("calendar."));
  const missing = ids.filter((id) => !st(id));
  const [, , label] = STATUS[provider.status] ?? STATUS.disconnected;
  openModal(
    "Connection",
    `<div class="detail">
      <div class="facts">
        <div class="tile fact"><div class="sub">Source</div><b>${useMock ? "Demo Data" : provider.status === "sample" ? "Sample Data" : "Home Assistant"}</b><span>${esc(useMock ? "No access token in settings.js" : provider.status === "sample" ? `Waiting for ${C.ha.url}` : C.ha.url)}</span></div>
        <div class="tile fact"><div class="sub">Status</div><b>${label}</b><span>${new Date().toLocaleTimeString()}</span></div>
        <div class="tile fact"><div class="sub">Entities Found</div><b>${ids.length - missing.length} / ${ids.length}</b><span>${missing.length ? "Some IDs need updating" : "All configured entities present"}</span></div>
      </div>
      ${missing.length ? `<div class="sub">Not Found in Home Assistant</div><div class="tile missing">${missing.map(esc).join("<br>")}</div>` : ""}
      <div class="row-actions">
        ${useMock ? "" : `<button class="tile action primary" data-act="reconnect">${icon("refresh", 16)}Reconnect Now</button>`}
        <button class="tile action" data-act="reload">${icon("refresh", 16)}Reload Dashboard</button>
      </div>
    </div>`,
    {
      size: "md",
      onOpen: (body) => {
        body.addEventListener("click", (e) => {
          const act = e.target.closest("[data-act]")?.dataset.act;
          if (act === "reload") location.reload();
          if (act === "reconnect") {
            provider.reconnect();
            closeModal();
            toast("Reconnecting to Home Assistant");
          }
        });
      },
    },
  );
}
