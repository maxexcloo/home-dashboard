// The map of where everyone is.

// Leaflet + OpenStreetMap tiles, loaded on first use (needs internet on the tablet).

import { st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { esc } from "../../lib/dom.js";
import { ago } from "../../lib/format.js";
import { icon } from "../../lib/icons.js";
import { openModal } from "../../lib/popup.js";
import { avatar, coordsOf, placeOf, seenOf } from "./whereabouts.js";

let leafletReady = null;

function loadLeaflet() {
  leafletReady ??= new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
    document.head.append(css);
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    s.onload = () => resolve(window.L);
    s.onerror = () => {
      leafletReady = null;
      reject(new Error("offline"));
    };
    document.head.append(s);
  });
  return leafletReady;
}

function mapEntries() {
  const list = [
    ...C.people.map((p, i) => ({
      key: `p${i}`,
      name: p.name,
      color: p.color,
      src: p,
      group: "Family",
    })),
    ...(C.friends ?? []).map((f, i) => ({
      key: `f${i}`,
      name: f.name,
      color: f.color ?? "grey",
      src: f,
      group: "Friends",
    })),
  ];
  return list.map((e) => ({
    ...e,
    coords: coordsOf(e.src),
    place: placeOf(e.src),
    seen: seenOf(e.src),
  }));
}

export function openMap(focus) {
  const entries = mapEntries();
  const homeZone = st(C.home?.zone)?.attributes;
  const homeCoords = homeZone?.latitude != null ? [+homeZone.latitude, +homeZone.longitude] : null;
  let map = null;
  const markers = {};

  const row = (
    e,
  ) => `<button class="tile map-row tap c-${e.color} ${e.key === focus ? "on" : ""}" data-k="${e.key}">
      ${avatar(e.src, "sm")}
      <div><b>${esc(e.name)}</b><span>${esc(e.place[0])}${e.place[1] ? ` · ${esc(e.place[1])}` : ""}</span></div>
      <small>${e.coords ? ago(e.seen) : "No Location"}</small></button>`;

  openModal(
    "Where Is Everyone",
    `<div class="map-wrap">
      <div class="map" id="map"><div class="map-msg">Loading Map…</div></div>
      <div class="map-list">
        <div class="label">Family</div>${entries
          .filter((e) => e.group === "Family")
          .map(row)
          .join("")}
        ${
          C.friends?.length
            ? `<div class="label">Friends</div>${entries
                .filter((e) => e.group === "Friends")
                .map(row)
                .join("")}`
            : ""
        }
      </div>
    </div>`,
    {
      onOpen: (body) => {
        const select = (key) => {
          body
            .querySelectorAll(".map-row")
            .forEach((r) => r.classList.toggle("on", r.dataset.k === key));
          const e = entries.find((x) => x.key === key);
          if (map && e?.coords) map.flyTo(e.coords, 15, { duration: 0.8 });
        };
        body.querySelector(".map-list").addEventListener("click", (ev) => {
          const r = ev.target.closest("[data-k]");
          if (r) select(r.dataset.k);
        });

        loadLeaflet()
          .then((L) => {
            const el = body.querySelector("#map");
            if (!el?.isConnected) return;
            el.innerHTML = "";
            map = L.map(el, { zoomControl: false, attributionControl: true });
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
              maxZoom: 19,
              attribution: "© OpenStreetMap contributors",
            }).addTo(map);
            const pin = (label, cls, text) =>
              L.divIcon({
                className: "pin-wrap",
                html: `<div class="pin ${cls}">${text}</div><div class="pin-label">${esc(label)}</div>`,
                iconSize: [40, 40],
                iconAnchor: [20, 20],
              });
            const bounds = [];
            if (homeCoords) {
              L.marker(homeCoords, { icon: pin("Home", "home", icon("home", 18)) }).addTo(map);
              bounds.push(homeCoords);
            }
            for (const e of entries) {
              if (!e.coords) continue;
              markers[e.key] = L.marker(e.coords, {
                icon: pin(e.name, `c-${e.color}`, avatar(e.src)),
              })
                .addTo(map)
                .on("click", () => select(e.key));
              bounds.push(e.coords);
            }
            if (bounds.length) map.fitBounds(bounds, { padding: [70, 70], maxZoom: 15 });
            else map.setView([-33.87, 151.21], 12);
            const f = entries.find((e) => e.key === focus);
            if (f?.coords) map.setView(f.coords, 15);
            setTimeout(() => map?.invalidateSize(), 450);
          })
          .catch(() => {
            const el = body.querySelector("#map");
            if (el)
              el.innerHTML = `<div class="map-msg">The map needs an internet connection.<br>Locations are listed on the right.</div>`;
          });
        return () => map?.remove();
      },
    },
  );
}
