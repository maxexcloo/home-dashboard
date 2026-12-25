// Picks up a new version after a deploy, without anyone touching the tablet.

// When Home Assistant serves the dashboard (deploy.sh), each version lives in a folder of its own, v/<version>/.
// Every few minutes, see whether a newer one has been deployed and switch to it through the start page.

import { MIN } from "../lib/format.js";

const deployedVersion = location.pathname.match(/\/v\/([^/]+)\/[^/]*$/)?.[1];

if (deployedVersion)
  setInterval(() => {
    fetch("../../version.txt", { cache: "no-store" })
      .then((r) => (r.ok ? r.text() : null))
      .then(
        (v) =>
          v &&
          v.trim() !== deployedVersion &&
          location.replace("../../index.html" + location.search),
      )
      .catch(() => {});
  }, 5 * MIN);
