// Copy to settings.js and fill in. settings.js is ignored by git.
window.DASHBOARD_SETTINGS = {
  // Home Assistant: a long-lived access token (Profile → Security); empty shows demo data
  "home-assistant-access-token": "",
  "home-assistant-url": "http://homeassistant.local:8123",

  // Home
  "home-suburb": "Central",
  "home-tagline": "Family Dashboard",
  "kiosk-screensaver": "switch.dashboard_tablet_screensaver_active",
  "memories-favourite": "Dog",

  // Weather
  "weather-seoul": "weather.seoul",
  "weather-sydney": "weather.sydney",

  // People: `phone` is the device name in notify.mobile_app_<phone> and sensor.portable_<phone>_*
  "calendar-shared": "calendar.together",
  "person-1-calendar": "calendar.alex",
  "person-1-entity": "person.alex",
  "person-1-name": "Alex",
  "person-1-phone": "alexs_iphone",
  "person-1-photo": "people/alex.svg",
  "person-1-reminders": "todo.alex_reminders",
  "person-2-calendar": "calendar.sam",
  "person-2-entity": "person.sam",
  "person-2-name": "Sam",
  "person-2-phone": "sams_iphone",
  "person-2-photo": "people/sam.svg",
  "person-2-reminders": "todo.sam_reminders",

  // Air Quality: the start of each monitor's sensor IDs, and the bedroom's CO₂ sensor
  "air-bedroom": "bedroom_air_monitor",
  "air-bedroom-co2": "sensor.bedroom_air_monitor_co2",
  "air-living-room": "living_room_air_monitor",

  // Cameras
  "camera-1-entity": "camera.front_door",
  "camera-1-name": "Front Door",
  "camera-2-entity": "camera.garden",
  "camera-2-name": "Garden",

  // Transport: where each route goes, and its Transport NSW trip sensors' IDs up to `_trip_1`
  "transport-ferry-1-to": "Circular Quay",
  "transport-ferry-1-trip": "home_wharf_to_circular_quay",
  "transport-ferry-2-to": "Parramatta",
  "transport-ferry-2-trip": "home_wharf_to_parramatta",
  "transport-train-1-to": "Central",
  "transport-train-1-trip": "home_station_to_central",
  "transport-train-2-to": "Hornsby",
  "transport-train-2-trip": "home_station_to_hornsby",

  // Vacuum: its name in its entity IDs, and each room's [x, y, width, height] on a 316 × 231 map
  "vacuum-id": "bingo",
  "vacuum-plan":
    '{"Hallway":[160,157,156,74],"Living room":[0,0,156,153],"Kitchen":[160,0,156,74],"Bedroom":[160,78,156,75],"Bathroom":[0,157,156,74]}',
};
