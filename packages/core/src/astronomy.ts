import type { Place } from './weather';

// Where the sun and the moon are in the sky, to about a degree, by the usual short formulas. Angles are in radians.
const RAD = Math.PI / 180;
const TILT = 23.4397 * RAD; // of the earth's axis
const HORIZON = -0.833 * RAD; // the sun's middle at sunrise and sunset, as the air bends its light

export interface Body {
  altitude: number; // over the horizon, in degrees
  way: number; // from 0 where it rises to 1 where it sets
  turn: number; // from -PI to PI: its hour angle, 0 when it is highest
}

const daysOf = (date: Date) => date.getTime() / 86_400_000 - 10_957.5; // since noon UTC on 1 January 2000

function sunLongitude(days: number) {
  const m = (357.5291 + 0.98560028 * days) * RAD;
  return m + (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m) + 282.9372) * RAD;
}

function bodyAt(days: number, { latitude, longitude }: Place, l: number, b: number): Body {
  const ascension = Math.atan2(Math.sin(l) * Math.cos(TILT) - Math.tan(b) * Math.sin(TILT), Math.cos(l));
  const declination = Math.asin(Math.sin(b) * Math.cos(TILT) + Math.cos(b) * Math.sin(TILT) * Math.sin(l));
  const angle = (280.16 + 360.9856235 * days + longitude) * RAD - ascension;
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  const lat = latitude * RAD;
  const altitude = Math.asin(Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(turn));
  // Its hour angle when it sets. Near the poles it may not set for months.
  const setting = Math.acos(Math.min(1, Math.max(-1,
    (Math.sin(HORIZON) - Math.sin(lat) * Math.sin(declination)) / Math.max(1e-6, Math.cos(lat) * Math.cos(declination)))));
  return { altitude: altitude / RAD, way: 0.5 + turn / (2 * Math.max(0.01, setting)), turn };
}

export function sunAt(date: Date, place: Place): Body {
  const days = daysOf(date);
  return bodyAt(days, place, sunLongitude(days), 0);
}

// `phase` goes from 0 (new) over 0.5 (full) to 1.
export function moonAt(date: Date, place: Place): Body & { phase: number } {
  const days = daysOf(date);
  const l = (218.316 + 13.176396 * days + 6.289 * Math.sin((134.963 + 13.064993 * days) * RAD)) * RAD;
  const b = 5.128 * Math.sin((93.272 + 13.22935 * days) * RAD) * RAD;
  const phase = (l - sunLongitude(days)) / (2 * Math.PI);
  return { ...bodyAt(days, place, l, b), phase: phase - Math.floor(phase) };
}

// A guess from the device's time zone, for when the place isn't known.
export function guessPlace(date: Date): Place {
  const [january, july] = [0, 6].map(month => new Date(date.getFullYear(), month, 1).getTimezoneOffset());
  // Clocks change in summer, which is in January in the south. Most places where they never change are nearer the equator.
  const latitude = january === july ? 25 : january > july ? 44 : -36;
  return { latitude, longitude: -Math.max(january, july) / 4 };
}

// The next sunrise or sunset within a day, or null where there is none, as in a polar summer.
export function nextSunEvent(date: Date, place: Place): { kind: 'sunrise' | 'sunset'; at: Date } | null {
  const isUp = (time: number) => sunAt(new Date(time), place).altitude * RAD > HORIZON;
  const start = date.getTime(), step = 600_000, up = isUp(start);
  for (let time = start + step; time <= start + 86_400_000; time += step) {
    if (isUp(time) === up) continue;
    let before = time - step, after = time;
    while (after - before > 10_000) {
      const middle = (before + after) / 2;
      if (isUp(middle) === up) before = middle;
      else after = middle;
    }
    return { kind: up ? 'sunset' : 'sunrise', at: new Date(after) };
  }
  return null;
}
