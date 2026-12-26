# Home Dashboard

Home Assistant wall dashboard for a 2944 × 1840 Android tablet: weather, people,
transport, Bingo (the vacuum), air quality, photos and cameras. It is a static
page with no build step, drawn on a fixed 1472 × 920 canvas and scaled to fit.

## Setup

Copy the private files Git ignores, then fill them in:

```sh
cp -Rn example/. .
```

- `settings.js`: names, places, entity IDs and a long-lived access token
  (Profile → Security) for a non-admin Home Assistant user. Without a token the
  dashboard shows demo data. Anyone who can load the page can read this file, so
  keep the dashboard off the internet.
- `memories/`: the demo's photos.
- `people/`: your profile photos.

Everything else, such as colours, cities and timings, is in
[`src/lib/config.js`](src/lib/config.js). Missing entities show "—"; tap the
status pill to list them.

### Data Sources

- **Air Quality:** rated on PM2.5 (≤ 12 good, ≤ 35 moderate), CO₂ (≤ 800,
  ≤ 1200 ppm) and VOC (≤ 220, ≤ 660 ppb).
- **Bingo:** Roborock integration sensors and map image. The integration does not
  expose the robot's camera.
- **Holidays:** the Holiday integration's calendar, found by itself. On a public
  holiday the date turns red and names it; add `?holiday=Name` to preview one.
- **Map:** Leaflet and OpenStreetMap, loaded from the internet when opened.
- **Memories:** favourite photos in Immich. Today's date in earlier years shows
  first, then the nearest date within a week, then any favourite. `serve.py`
  needs `IMMICH_URL` and `IMMICH_API_KEY` in its environment, never in
  `settings.js`; the key needs only the `asset.read` and `asset.view`
  permissions.
- **People:** the iPhone Companion app provides location, battery and the
  `notify.mobile_app_*` service used by Ping. Calendars with a `person` show on
  that person's page.
- **Reminders:** see [Apple Reminders](ha/apple-reminders-setup.md).
- **Tablet Screen:** [an automation](ha/dashboard-tablet-screen.yaml) turns it on
  and off with the hallway.
- **Weather:** one weather entity per city.

## Deployment

Pushes to `main` publish `ghcr.io/maxexcloo/home-dashboard`, tagged `latest` and
`<date>-<workflow-run-number>`. Mount `settings.js` into `/app`, plus `people/`
for your own photos, set `IMMICH_URL` and `IMMICH_API_KEY`, and serve port 8080
behind a private address. The dashboard reloads itself when the container
restarts.

[Kubelab](https://github.com/maxexcloo/kubelab/tree/main/apps/base/home-dashboard)
runs mine, with each setting a field of the same name in 1Password, except the
Home Assistant token in `provider-home-assistant-access-token`; the Immich key is
in `provider-immich-api-key`.

## Development

Install the [shared Mise configuration](https://github.com/maxexcloo/dotfiles#shared-tools--tasks)
before running local Mise tasks:

```sh
mise run check
mise run serve   # http://localhost:8080, proxying Home Assistant and Immich
```

Add `?mock=1` or `?mock=0` to force demo or live data, `?theme=dark` or
`?theme=light` to pin the theme and `?rest=1` to try the screensaver pause.

- `example/`: templates for the private files
- `ha/`: Home Assistant automations to paste in
- `src/app.js`: starts everything and redraws a card when its entities change
- `src/cards/<card>/`: each card's code, popup and styles
- `src/data/`: live state (`home.js`), Home Assistant client and demo data
- `src/header/`: connection button and day/night switch
- `src/kiosk/`: scaling, resting under the screensaver and reloading updates
- `src/lib/`, `src/styles/`: configuration, shared code and styles

## Licence

AGPL-3.0 - see [LICENSE](LICENSE).
