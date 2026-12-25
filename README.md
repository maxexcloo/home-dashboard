# Home Dashboard

Home Assistant wall dashboard for a 2944 × 1840 Android tablet: weather, people,
transport, Bingo (the vacuum), air quality, photos and cameras. It is a static
page with no build step, drawn on a fixed 1472 × 920 canvas and scaled to fit.

```sh
mise run serve   # http://localhost:8080, proxying REST calls to Home Assistant
mise run check   # formatting, linting, scripts and workflows
```

Add `?mock=1` or `?mock=0` to force demo or live data, `?theme=dark` or
`?theme=light` to pin the theme and `?rest=1` to try the screensaver pause.

## Layout

- `example/`: templates for the private files
- `src/app.js`: starts everything and redraws a card when its entities change
- `src/cards/<card>/`: each card's code, popup and styles
- `src/data/`: live state (`home.js`), Home Assistant client and demo data
- `src/header/`: connection button and day/night switch
- `src/kiosk/`: scaling, resting under the screensaver and reloading updates
- `src/lib/`, `src/styles/`: shared code and styles
- `ha/`: Home Assistant automations to paste in

## Setup

```sh
cp -Rn example/. .
```

This copies the private files Git ignores, with demo data switched on:

- `config.js`: set `mock: false`, `ha.url`, the entity IDs and Bingo's floor
  plan. Missing entities show "—"; tap the status pill to list them.
- `memories/`, `people/`: your photos.
- `secrets.js`: a long-lived access token (Profile → Security) for a non-admin
  Home Assistant user. Anyone who can load the page can read it, so keep the
  dashboard off the internet.

### Data Sources

- **Air Quality:** rated on PM2.5 (≤ 12 good, ≤ 35 moderate), CO₂ (≤ 800,
  ≤ 1200 ppm) and VOC (≤ 220, ≤ 660 ppb).
- **Bingo:** Roborock integration sensors and map image. The integration does not
  expose the robot's camera.
- **Friends:** Find My does not share locations with Home Assistant, so each
  friend needs a tracker such as the Companion app, iCloud3 or OwnTracks.
- **Map:** Leaflet and OpenStreetMap, loaded from the internet when opened.
- **Memories:** add photos to `memories/` and `memories.json`. Today's date in
  earlier years shows first, then the nearest date within a week, then any photo
  tagged `memories.favourite`.
- **People:** the iPhone Companion app provides location, battery and the
  `notify.mobile_app_*` service used by Ping. Calendars with a `person` show on
  that person's page.
- **Reminders:** see [Apple Reminders](ha/apple-reminders-setup.md).
- **Weather:** one weather entity per city.

## Deployment

Each push to `main` publishes `ghcr.io/maxexcloo/home-dashboard`. Mount
`config.js` and `secrets.js` into `/app`, plus `memories/` and `people/` for your
own photos, and serve port 8080 behind a private address. The dashboard reloads
itself when the container restarts.
