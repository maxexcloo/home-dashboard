// Sunrise and sunset for a place.

const RAD = Math.PI / 180;
const DAY_MS = 864e5;
const J1970 = 2440588;
const J2000 = 2451545;
const J0 = 0.0009;
const OBLIQUITY = RAD * 23.4397;

// Sunrise, solar noon and sunset nearest to `date` (the standard NOAA-style solar
// position approximation, accurate to about a minute).
export function sunTimes(date, lat, lon) {
  const lw = RAD * -lon;
  const phi = RAD * lat;
  const d = date.valueOf() / DAY_MS - 0.5 + J1970 - J2000;
  const n = Math.round(d - J0 - lw / (2 * Math.PI));
  const transit = (ht) => J0 + (ht + lw) / (2 * Math.PI) + n;
  const ds = transit(0);
  const M = RAD * (357.5291 + 0.98560028 * ds);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(OBLIQUITY) * Math.sin(L));
  const solarJ = (t) => J2000 + t + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const noon = solarJ(ds);
  const cosW =
    (Math.sin(RAD * -0.833) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  const w = Math.acos(Math.max(-1, Math.min(1, cosW)));
  const set = solarJ(transit(w));
  const toDate = (j) => new Date((j + 0.5 - J1970) * DAY_MS);
  return { sunrise: toDate(noon - (set - noon)), noon: toDate(noon), sunset: toDate(set) };
}
