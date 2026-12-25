// What the weather is: conditions in words, forecasts, wind, and the time of day in each city's sky.

import { provider, st } from "../../data/home.js";
import { C } from "../../lib/config.js";
import { sunTimes } from "../../lib/daylight.js";
import { cap, MIN } from "../../lib/format.js";
import { redraw } from "../../lib/redraw.js";
import { pickScene } from "./pixel-weather.js";

const WEATHER = {
  sunny: ["sun", "Sunny", "c-orange"],
  "clear-night": ["moon", "Clear", "c-purple"],
  partlycloudy: ["cloudSun", "Partly cloudy", "c-amber"],
  cloudy: ["cloud", "Cloudy", "c-grey"],
  fog: ["cloud", "Foggy", "c-grey"],
  rainy: ["rain", "Rain", "c-blue"],
  pouring: ["rain", "Heavy rain", "c-blue"],
  lightning: ["rain", "Storms", "c-purple"],
  "lightning-rainy": ["rain", "Storms", "c-purple"],
  windy: ["wind", "Windy", "c-teal"],
  "windy-variant": ["wind", "Windy", "c-teal"],
  snowy: ["snow", "Snow", "c-blue"],
  "snowy-rainy": ["snow", "Sleet", "c-blue"],
  hail: ["snow", "Hail", "c-blue"],
  exceptional: ["alert", "Severe weather", "c-red"],
};

export const wx = (s) => WEATHER[s] ?? ["cloud", s ? cap(s) : "—", "c-grey"];
export let forecasts = {};

export function wxView(c, w) {
  const s = w?.state,
    label = wx(s)[1];
  if (!c.forecastCondition || !/rain|lightning|pouring|hail/.test(s ?? ""))
    return { state: s, label };
  const chance = forecasts[c.weather]?.[0]?.precipitation_probability;
  return { state: chance >= 80 ? s : "partlycloudy", label: `${label} likely` };
}

export async function refreshForecasts() {
  await Promise.all(
    C.cities
      .filter((c) => c.weather)
      .map(async (c) => {
        try {
          forecasts[c.weather] = await provider.fetchForecast(c.weather, "daily");
        } catch {}
      }),
  );
  redraw("weather");
}

// The pixel scene for a city's weather right now.
export const sceneNow = (c, w, now) =>
  pickScene(w?.state, {
    phase: skyPhase(c, now),
    temp: parseFloat(w?.attributes?.temperature),
    wind: windKmh(w?.attributes),
  });

// Where the sun is at a city: "golden" in the 45 minutes before sunset and the 40 after sunrise,
// "twilight" in the 40 minutes after sunset and the 30 before sunrise, otherwise "day" or "night".
export function skyPhase(c, now) {
  if (c.lat == null) return "day";
  const { sunrise, sunset } = sunTimes(now, c.lat, c.lon);
  const t = +now;
  if (t >= +sunset - 45 * MIN && t < +sunset) return "golden";
  if (t >= +sunset && t < +sunset + 40 * MIN) return "twilight";
  if (t >= +sunrise - 30 * MIN && t < +sunrise) return "twilight";
  if (t >= +sunrise && t < +sunrise + 40 * MIN) return "golden";
  return t > +sunrise && t < +sunset ? "day" : "night";
}

// A weather entity's wind speed in km/h, whatever unit Home Assistant reports it in.
export function windKmh(a) {
  const v = parseFloat(a?.wind_speed);
  if (!Number.isFinite(v)) return null;
  const per = { "m/s": 3.6, mph: 1.609, kn: 1.852, "ft/s": 1.097 }[a.wind_speed_unit] ?? 1;
  return v * per;
}

// The time of day at home (the first city), from its sunrise and sunset: dawn and sunrise around sunrise,
// morning then day, sunset either side of sundown, then dusk, evening and night. It colours the transport
// scenes; from dusk the lights come on there and the dashboard turns dark; and it rains on the card when
// the home weather says so.
const RAIN = new Set(["rainy", "pouring", "lightning-rainy"]);

export function homeSky(now) {
  const c = C.cities[0] ?? {};
  let tod = "day";
  if (c.lat != null) {
    const { sunrise, sunset } = sunTimes(new Date(now), c.lat, c.lon);
    const r = (now - sunrise) / MIN,
      s = (now - sunset) / MIN;
    tod =
      r < -45 || s >= 75
        ? "night"
        : r < 0
          ? "dawn"
          : r < 45
            ? "sunrise"
            : r < 180
              ? "morning"
              : s < -75
                ? "day"
                : s < 10
                  ? "sunset"
                  : s < 35
                    ? "dusk"
                    : "evening";
  }
  return {
    tod,
    lit: ["dusk", "evening", "night"].includes(tod),
    rain: RAIN.has(wxView(c, st(c.weather)).state),
  };
}
