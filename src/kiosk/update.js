// Picks up a new version or changed settings without anyone touching the tablet: serve.py's version changes each
// time it starts, so reload when it does.

import { MIN } from "../lib/format.js";

const fetchVersion = () => fetch("version").then((r) => (r.ok ? r.text() : null));

let loaded = null;

function check() {
  fetchVersion()
    .then((version) => {
      if (!version) return;
      loaded ??= version;
      if (version !== loaded) location.reload();
    })
    .catch(() => {});
}

check();
setInterval(check, 5 * MIN);
