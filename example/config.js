// Dashboard configuration. Edit entity IDs here to match your Home Assistant.
// Anything pointing at a missing entity just shows "—". Tap the status pill on the
// dashboard to list configured IDs that Home Assistant doesn't recognise.
window.DASHBOARD_CONFIG = {
  // true = demo data, no Home Assistant connection. Override per-load with ?mock=0 / ?mock=1.
  mock: true,
  // true = show the demo data until Home Assistant connects, then switch to the real data.
  sampleUntilConnected: true,

  ha: {
    url: "http://homeassistant.local:8123",
    // Long-lived access token, kept in secrets.js (not in git). Anyone who can load this page can read it.
    token: window.DASHBOARD_SECRETS?.haToken ?? "",
    // REST calls (calendars) go through serve.py's /ha proxy, so HA needs no CORS setup.
    restBase: "/ha",
  },

  // If Home Assistant is unreachable for this long, reload the page.
  reloadAfterOfflineMs: 5 * 60 * 1000,

  // `title` and `tagline` are the dashboard header; `suburb` is shown when someone is at home.
  home: {
    title: "Home",
    tagline: "Family Dashboard",
    suburb: "Central",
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
      weather: "weather.sydney",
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
      weather: "weather.seoul",
    },
  ],

  // Location comes from the HA iPhone app: `person` (with GPS attributes) + its geocoded location sensor.
  // `photo` is a profile picture (square works best). Without one, the picture set on the person in
  // Home Assistant is used, then their initial.
  people: [
    {
      name: "Alex",
      color: "orange",
      photo: "people/alex.svg",
      person: "person.alex",
      battery: "sensor.alexs_iphone_battery_level",
      location: "sensor.alexs_iphone_geocoded_location",
      notify: "notify.mobile_app_alexs_iphone",
      // Her own reminders list for her page; leave it out to show the shared list (`reminders` below) instead.
      reminders: "todo.alex_reminders",
    },
    {
      name: "Sam",
      color: "green",
      photo: "people/sam.svg",
      person: "person.sam",
      battery: "sensor.sams_iphone_battery_level",
      location: "sensor.sams_iphone_geocoded_location",
      notify: "notify.mobile_app_sams_iphone",
      reminders: "todo.sam_reminders",
    },
  ],

  // Ping: quick messages sent as a push notification through each person's `notify` service
  // (the HA iPhone app creates notify.mobile_app_<phone>).
  ping: {
    title: "Ping from Home",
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
    { entity: "calendar.alex", tag: "Alex", color: "orange", person: "Alex" },
    { entity: "calendar.sam", tag: "Sam", color: "green", person: "Sam" },
    { entity: "calendar.together", tag: "Together", color: "purple", person: ["Alex", "Sam"] },
  ],
  // On a NSW public holiday "Today" turns red and names it (worked out on the dashboard; false to turn off).
  holidays: "nsw",

  // Any sensor can be left out. Ratings use PM2.5 (µg/m³), CO₂ (ppm) and VOC (ppb).
  airQuality: [
    {
      name: "Living Room",
      pm25: "sensor.living_room_air_monitor_pm2_5",
      co2: "sensor.living_room_air_monitor_co2",
      voc: "sensor.living_room_air_monitor_tvoc",
      temperature: "sensor.living_room_air_monitor_temperature",
      humidity: "sensor.living_room_air_monitor_humidity",
    },
    {
      name: "Bedroom",
      pm25: "sensor.bedroom_air_monitor_pm2_5",
      co2: "sensor.bedroom_air_monitor_co2",
      temperature: "sensor.bedroom_air_monitor_temperature",
      humidity: "sensor.bedroom_air_monitor_humidity",
    },
  ],

  // "On this day" photos. List photos in the manifest as { file, date: "YYYY-MM-DD", caption, tags: [...] }.
  // Photos from today's date in past years come first, preferring ones tagged with `favourite`;
  // otherwise the nearest date within a week, then any favourite photo.
  memories: {
    manifest: "memories/memories.json",
    favourite: "Dog",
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
  kiosk: { screensaver: "switch.dashboard_tablet_screensaver_active" },

  cameras: [
    { name: "Front Door", entity: "camera.front_door", tint: "blue" },
    { name: "Garden", entity: "camera.garden", tint: "green" },
  ],

  // Roborock integration entities.
  vacuum: {
    name: "Bingo",
    entity: "vacuum.bingo",
    status: "sensor.bingo_status", // charging, segment_cleaning, washing_the_mop, …
    progress: "sensor.bingo_cleaning_progress",
    battery: "sensor.bingo_battery",
    room: "sensor.bingo_current_room", // falls back to defaultRoom
    mopMode: "select.bingo_mop_intensity", // "off" = vacuum only
    cleaningMode: "select.bingo_cleaning_mode", // vacuum, mop or vac_and_mop
    lastCleanEnd: "sensor.bingo_last_clean_end",
    dryingLeft: "sensor.bingo_dock_mop_drying_remaining_time", // hours
    cleanArea: "sensor.bingo_cleaning_area",
    cleanTime: "sensor.bingo_cleaning_time",
    map: "image.bingo_map_0", // Roborock map image entity
    // The dock's jobs on the card: tanks and dock errors, and how long the parts have left (hours).
    dockError: "sensor.bingo_dock_error", // water_empty, waste_water_tank_full, no_dustbin, …
    waterShortage: "binary_sensor.bingo_water_shortage", // Bingo's own small tank (refills from the dock when it next sets out)
    cleanWaterBox: "binary_sensor.bingo_dock_clean_water_box", // the dock's clean water tank: on = needs refilling
    dirtyWaterBox: "binary_sensor.bingo_dock_dirty_water_box",
    parts: {
      filter: "sensor.bingo_filter_time_left",
      mainBrush: "sensor.bingo_main_brush_time_left",
      sideBrush: "sensor.bingo_side_brush_time_left",
      sensors: "sensor.bingo_sensor_time_left",
      strainer: "sensor.bingo_dock_strainer_time_left",
    },
    camera: "", // Roborock's camera isn't exposed by the HA integration; set a camera.* here if you get one
    defaultRoom: "Living Room",
    // The house map: each room's box as [x, y, width, height] in the space Bingo has, and the room its dock is in.
    dockRoom: "Hallway",
    plan: (W, H) => {
      const w = (W - 4) / 2,
        h = (H - 8) / 3;
      return {
        Hallway: [w + 4, 2 * h + 8, w, h],
        "Living room": [0, 0, w, 2 * h + 4],
        Kitchen: [w + 4, 0, w, h],
        Bedroom: [w + 4, h + 4, w, h],
        Bathroom: [0, 2 * h + 8, w, h],
      };
    },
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
      to: "Circular Quay",
      heading: "left",
      amberUnderMins: 11,
      blinkUnderMins: 7,
      dimWithinMins: 5,
      blinkWithinMins: 10,
      entities: [1, 2, 3].map(
        (n) => `sensor.home_wharf_to_circular_quay_trip_${n}_departure_from_origin`,
      ),
    },
    {
      title: "Ferry",
      icon: "ship",
      color: "blue",
      to: "Parramatta",
      heading: "right",
      amberUnderMins: 11,
      blinkUnderMins: 7,
      dimWithinMins: 5,
      blinkWithinMins: 10,
      entities: [1, 2, 3].map(
        (n) => `sensor.home_wharf_to_parramatta_trip_${n}_departure_from_origin`,
      ),
    },
    {
      title: "Train",
      icon: "train",
      color: "purple",
      to: "Central",
      heading: "left",
      amberUnderMins: 15,
      blinkUnderMins: 10,
      dimWithinMins: 10,
      blinkWithinMins: 10,
      entities: [1, 2, 3].map(
        (n) => `sensor.home_station_to_central_trip_${n}_departure_from_origin`,
      ),
    },
    {
      title: "Train",
      icon: "train",
      color: "purple",
      to: "Hornsby",
      heading: "right",
      amberUnderMins: 15,
      blinkUnderMins: 10,
      dimWithinMins: 10,
      blinkWithinMins: 10,
      entities: [1, 2, 3].map(
        (n) => `sensor.home_station_to_hornsby_trip_${n}_departure_from_origin`,
      ),
    },
  ],
};
