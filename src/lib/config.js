// The dashboard's configuration, and the options in the page's address. Names, places and entity IDs come from
// settings.js. Anything pointing at a missing entity just shows "—"; tap the status pill to list them.

const S = window.DASHBOARD_SETTINGS;

export const params = new URLSearchParams(location.search);

const person = (n, color) => ({
  name: S[`person-${n}-name`],
  color,
  photo: S[`person-${n}-photo`],
  person: S[`person-${n}-entity`],
  battery: `sensor.${S[`person-${n}-phone`]}_battery_level`,
  location: `sensor.${S[`person-${n}-phone`]}_geocoded_location`,
  notify: `notify.mobile_app_${S[`person-${n}-phone`]}`,
  reminders: S[`person-${n}-reminders`],
});

const trips = (route) =>
  [1, 2, 3].map((n) => `sensor.${S[`transport-${route}-trip`]}_trip_${n}_departure_from_origin`);

const vacuum = S["vacuum-id"];
const vacuumPlan = JSON.parse(S["vacuum-plan"]);

export const C = {
  // true = show the demo data until Home Assistant connects, then switch to the real data.
  sampleUntilConnected: true,

  ha: {
    url: S["home-assistant-url"],
    // Without a token the dashboard shows demo data. Anyone who can load this page can read it.
    token: S["home-assistant-access-token"],
    // REST calls (calendars) go through serve.py's /ha proxy, so HA needs no CORS setup.
    restBase: "/ha",
  },

  // If Home Assistant is unreachable for this long, reload the page.
  reloadAfterOfflineMs: 5 * 60 * 1000,

  // `title` and `tagline` are the dashboard header; `suburb` is shown when someone is at home.
  home: {
    title: "Mi Casa, Su Casa",
    tagline: S["home-tagline"],
    suburb: S["home-suburb"],
    zone: "zone.home",
  },

  // Clock + weather per city. The first city sets the date shown on the dashboard.
  // lat/lon drive each tile's sunrise-to-sunset colour wash. dateStyle "ko" shows the date
  // Korean-style (OCT · 21 · 수요일); "ko-full" shows it all in Korean (10월 21일 수요일) under the
  // city's labelKo (서울); otherwise WED · 21 · OCT. landmark puts a little pixel landmark at the foot of
  // the weather stub: "bridge" (Harbour Bridge), "opera", "tower" (N Seoul Tower) or "gate" (Gwanghwamun).
  // Add a weather entity per city (e.g. Met.no or OpenWeatherMap integration, one per location).
  // forecastCondition: the entity's condition is the day's forecast, not the weather now (the Bureau of
  // Meteorology's is): when it's wet the card says "likely" and the scenes stay fair unless rain is 80%+ likely.
  cities: [
    {
      label: "Sydney",
      flag: "🇦🇺",
      tz: "Australia/Sydney",
      lat: -33.87,
      lon: 151.21,
      landmark: "bridge",
      weather: S["weather-sydney"],
      forecastCondition: true,
    },
    {
      label: "Seoul",
      labelKo: "서울",
      flag: "🇰🇷",
      tz: "Asia/Seoul",
      lat: 37.57,
      lon: 126.98,
      dateStyle: "ko-full",
      landmark: "gate",
      weather: S["weather-seoul"],
    },
  ],

  // Location comes from the HA iPhone app: `person` (with GPS attributes) + its geocoded location sensor.
  // The optional photo is a profile picture (square works best). Without one, the picture set on the person in
  // Home Assistant is used, then their initial.
  people: [person(1, "orange"), person(2, "green")],

  // Ping: quick messages sent as a push notification through each person's `notify` service
  // (the HA iPhone app creates notify.mobile_app_<phone>).
  ping: {
    title: "Ping from Mi Casa",
    messages: [
      "👋 Hey!",
      "🍝 Dinner's ready",
      "🏠 When are you home?",
      "📞 Call me when you can",
      "🛒 Grab something on the way?",
      "❤️ Thinking of you",
    ],
  },

  // Friends need a Home Assistant tracker with latitude/longitude — Find My itself doesn't
  // share friends' locations with HA. Options: the friend's own HA Companion app, iCloud3
  // (Family Sharing members), or OwnTracks. `location` (a geocoded sensor) is optional.
  // e.g. { name: "Jess", color: "teal", entity: "device_tracker.jess_iphone", location: "sensor.jess_iphone_geocoded_location" }
  friends: [],

  // Each calendar's events get that calendar's tag + colour.
  // Set `person` (a name, or a list for shared calendars) to show that calendar's
  // current/next event on the person's tile.
  calendars: [
    {
      entity: S["person-1-calendar"],
      tag: S["person-1-name"],
      color: "orange",
      person: S["person-1-name"],
    },
    {
      entity: S["person-2-calendar"],
      tag: S["person-2-name"],
      color: "green",
      person: S["person-2-name"],
    },
    {
      entity: S["calendar-shared"],
      tag: "Together",
      color: "purple",
      person: [S["person-1-name"], S["person-2-name"]],
    },
  ],
  // On a NSW public holiday "Today" turns red and names it (worked out on the dashboard; false to turn off).
  holidays: "nsw",

  // Any sensor can be left out. Ratings use PM2.5 (µg/m³), CO₂ (ppm) and VOC (ppb).
  airQuality: [
    {
      name: "Living Room",
      pm25: `sensor.${S["air-living-room"]}_pm2_5`,
      co2: `sensor.${S["air-living-room"]}_co2`,
      voc: `sensor.${S["air-living-room"]}_tvoc`,
      temperature: `sensor.${S["air-living-room"]}_temperature`,
      humidity: `sensor.${S["air-living-room"]}_humidity`,
    },
    {
      name: "Bedroom",
      pm25: `sensor.${S["air-bedroom"]}_pm2_5`,
      co2: S["air-bedroom-co2"],
      temperature: `sensor.${S["air-bedroom"]}_temperature`,
      humidity: `sensor.${S["air-bedroom"]}_humidity`,
    },
  ],

  // "On this day" photos. List photos in the manifest as { file, date: "YYYY-MM-DD", caption, tags: [...] }.
  // Photos from today's date in past years come first, preferring ones tagged with `favourite`;
  // otherwise the nearest date within a week, then any favourite photo.
  memories: {
    manifest: "memories/memories.json",
    favourite: S["memories-favourite"],
    rotateSeconds: 30,
  },

  // Shared reminders from a Home Assistant to-do list (todo.*), shown under the two of them.
  // `show` = how many open reminders fit on the strip; the rest open in a full list.
  // Fed from Apple Reminders by an iPhone Shortcut + the automation in ha/apple-reminders-sync.yaml.
  reminders: { entity: "todo.apple_reminders", title: "Reminders", show: 2 },
  // The handwriting on the people card to start with; tap "Today" on the card to try others.
  handwriting: "Sedgwick Ave",

  // The wall tablet (Kiosk Satellite app). While its screensaver is on, the dashboard rests: animations, Bingo's
  // map updates and camera refreshes pause until it wakes. Only on the tablet itself.
  kiosk: { screensaver: S["kiosk-screensaver"] },

  cameras: [
    { name: S["camera-1-name"], entity: S["camera-1-entity"], tint: "blue" },
    { name: S["camera-2-name"], entity: S["camera-2-entity"], tint: "green" },
  ],

  // Roborock integration entities.
  vacuum: {
    name: "Bingo",
    entity: `vacuum.${vacuum}`,
    status: `sensor.${vacuum}_status`, // charging, segment_cleaning, washing_the_mop, …
    progress: `sensor.${vacuum}_cleaning_progress`,
    battery: `sensor.${vacuum}_battery`,
    room: `sensor.${vacuum}_current_room`, // falls back to defaultRoom
    mopMode: `select.${vacuum}_mop_intensity`, // "off" = vacuum only
    cleaningMode: `select.${vacuum}_cleaning_mode`, // vacuum, mop or vac_and_mop
    lastCleanEnd: `sensor.${vacuum}_last_clean_end`,
    dryingLeft: `sensor.${vacuum}_dock_mop_drying_remaining_time`, // hours
    cleanArea: `sensor.${vacuum}_cleaning_area`,
    cleanTime: `sensor.${vacuum}_cleaning_time`,
    map: `image.${vacuum}_map_0`, // Roborock map image entity
    // The dock's jobs on the card: tanks and dock errors, and how long the parts have left (hours).
    dockError: `sensor.${vacuum}_dock_error`, // water_empty, waste_water_tank_full, no_dustbin, …
    waterShortage: `binary_sensor.${vacuum}_water_shortage`, // Bingo's own small tank (refills from the dock when it next sets out)
    cleanWaterBox: `binary_sensor.${vacuum}_dock_clean_water_box`, // the dock's clean water tank: on = needs refilling
    dirtyWaterBox: `binary_sensor.${vacuum}_dock_dirty_water_box`,
    parts: {
      filter: `sensor.${vacuum}_filter_time_left`,
      mainBrush: `sensor.${vacuum}_main_brush_time_left`,
      sideBrush: `sensor.${vacuum}_side_brush_time_left`,
      sensors: `sensor.${vacuum}_sensor_time_left`,
      strainer: `sensor.${vacuum}_dock_strainer_time_left`,
    },
    camera: "", // Roborock's camera isn't exposed by the HA integration; set a camera.* here if you get one
    defaultRoom: "Living Room",
    // The house map: each room's box as [x, y, width, height] on the card's 316 × 231 map, and the room its dock is in.
    dockRoom: "Hallway",
    plan: (W, H) =>
      Object.fromEntries(
        Object.entries(vacuumPlan).map(([room, [x, y, w, h]]) => [
          room,
          [(x * W) / 316, (y * H) / 231, (w * W) / 316, (h * H) / 231],
        ]),
      ),
  },

  // Each row is one sensor. Supported shapes:
  //  - Transport NSW (trip planner) "..._departure_from_origin" timestamp sensors; the matching
  //    "..._delay" and "..._first_leg_line_name_short" sensors are picked up automatically
  //  - attributes.departure_time (ISO string or "HH:MM"), attributes.delay (min), attributes.destination
  //  - state = minutes until due
  transport: [
    // Routes with the same title share one heading on the card.
    // dimWithinMins: departures this many minutes away or fewer show dimmed: no time left to get there.
    // blinkWithinMins: the next departure you can still catch blinks its dot when it is this close.
    // amberUnderMins: the minutes in the bubble over the ferry or train turn amber when it's less than this
    // many minutes away (further out they're soft white, like "MIN").
    // blinkUnderMins: the minutes in the bubble over the ferry or train blink when it's less than this many
    // minutes away.
    // heading: which way the service travels ("left" or "right"): its sign goes on that side of the card,
    // and its little ferry or train comes in from the other side, through the home stop, and on out that way.
    {
      title: "Ferry",
      icon: "ship",
      color: "blue",
      to: S["transport-ferry-1-to"],
      heading: "left",
      amberUnderMins: 11,
      blinkUnderMins: 7,
      dimWithinMins: 5,
      blinkWithinMins: 10,
      entities: trips("ferry-1"),
    },
    {
      title: "Ferry",
      icon: "ship",
      color: "blue",
      to: S["transport-ferry-2-to"],
      heading: "right",
      amberUnderMins: 11,
      blinkUnderMins: 7,
      dimWithinMins: 5,
      blinkWithinMins: 10,
      entities: trips("ferry-2"),
    },
    {
      title: "Train",
      icon: "train",
      color: "purple",
      to: S["transport-train-1-to"],
      heading: "left",
      amberUnderMins: 15,
      blinkUnderMins: 10,
      dimWithinMins: 10,
      blinkWithinMins: 10,
      entities: trips("train-1"),
    },
    {
      title: "Train",
      icon: "train",
      color: "purple",
      to: S["transport-train-2-to"],
      heading: "right",
      amberUnderMins: 15,
      blinkUnderMins: 10,
      dimWithinMins: 10,
      blinkWithinMins: 10,
      entities: trips("train-2"),
    },
  ],
};
