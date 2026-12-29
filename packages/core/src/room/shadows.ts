import { coverOf } from '../weather';
import { paintClock, type ClockId } from './clocks';
import type { LightName } from '../pages';
import { BEAMS, CLOCK_X, CLOCK_Y, LAMPS, WINDOW_X, WINDOW_Y, moonlight, type Lights, type Sky } from './light';
import type { Box } from './space';
import type { Rect } from './sprites';
import { THINGS, WALL_H as WALL, WORLD_H, WORLD_W, type ThingName } from './world';

// Shadows that things cast, away from each light that is on: the sun or the moon where it falls through the window, the room
// light above, and the lamps around themselves. Daylight that comes from everywhere leaves only a faint line below things. They have a clear edge and are longer for higher things. Where they meet, the darkest counts.

// Something from `from` to `to` pixels over the floor, above the area `on`.
interface Caster { on: Box; from?: number; to: number }

// From where an object's picture starts.
const CASTERS: Partial<Record<ThingName, Caster[]>> = {
  shelf: [{ on: { x: 0, y: 0, w: 48, h: 15 }, to: 34 }],
  booktable: [{ on: { x: 0, y: 0, w: 32, h: 14 }, to: 13 }],
  desk: [{ on: { x: 0, y: 0, w: 48, h: 14 }, to: 13 }],
  bible: [{ on: { x: 0, y: 0, w: 44, h: 14 }, to: 17 }],
  // Its foot, its pole and its shade.
  lamp: [
    { on: { x: 4, y: 12, w: 8, h: 2 }, to: 2 }, { on: { x: 7, y: 12, w: 2, h: 1 }, to: 36 },
    { on: { x: 3, y: 10, w: 10, h: 5 }, from: 28, to: 36 }, { on: { x: 2, y: 11, w: 12, h: 3 }, from: 28, to: 36 },
  ],
  bed: [{ on: { x: 0, y: 0, w: 47, h: 30 }, to: 12 }],
  fridge: [{ on: { x: 3, y: 0, w: 26, h: 14 }, to: 34 }],
  music: [{ on: { x: 9, y: 17, w: 22, h: 13 }, to: 14 }],
  bowls: [{ on: { x: 3, y: 8, w: 11, h: 4 }, to: 4 }, { on: { x: 3, y: 20, w: 11, h: 4 }, to: 4 }],
};

// Lights so far away that all shadows go one way: how far for each pixel of height.
// The window's go the way of its beams.
const FAR = { window: { dx: -0.55 * 22 / 78, dy: 0.55 }, daylight: { dx: 0, dy: 0.06 }, ceiling: { dx: 0, dy: 0.1 } };
// Where the lamps are over the floor.
const NEAR: Partial<Record<LightName, { x: number; y: number; height: number }>> = {
  lamp: { x: 232, y: 124, height: 38 }, bedlamp: { x: 10, y: 94, height: 24 }, desklamp: { x: 184, y: 56, height: 26 },
};
type SourceName = 'window' | 'daylight' | LightName;

// On the wall, where a shadow is as far away as the thing sticks out.
// None from the window, which is in that wall itself.
const WALL_SHADOWS: Partial<Record<SourceName, Box[]>> = {
  ceiling: [{ x: WINDOW_X - 2, y: WINDOW_Y + 31, w: 48, h: 3 }, { x: 230, y: 30, w: 4, h: 6 }, { x: 54, y: 12, w: 34, h: 21 }],
  desklamp: [{ x: 221, y: 24, w: 12, h: 24 }], // fridge
};

// A light that is on, and how dark its shadows are.
export interface Source { name: SourceName; alpha: number }

export function shadowSources(sky: Sky, lights: Lights): Source[] {
  const light = 1 - sky.dark, cover = coverOf(sky.weather), day = light * (1 - 0.7 * cover);
  const moon = (1 - lights.ceiling) * moonlight(sky); // the room light outshines it
  const sources: Source[] = [
    { name: 'window', alpha: Math.max(0.3 * light * (1 - 0.85 * cover), 0.2 * moon) },
    { name: 'daylight', alpha: Math.max(0.1 * light, 0.06 * moon) },
    { name: 'ceiling', alpha: lights.ceiling * (0.26 - 0.14 * day) },
    ...(Object.keys(NEAR) as LightName[]).map(name => ({ name, alpha: 0.42 * lights[name] })),
  ];
  // Rounded, so that the shadows are not worked out again in every frame.
  return sources.map(s => ({ ...s, alpha: Math.round(s.alpha * 50) / 50 })).filter(s => s.alpha > 0);
}

// Where the window's beams are in a row of pixels, from left to right.
const beamsIn = (row: number) => BEAMS.flatMap(([[left, top], [right], , [end, bottom]]): [number, number][] => {
  const part = (row + 0.5 - top) / (bottom - top), shift = (end - left) * part;
  return part > 0 && part < 1 ? [[left + shift, right + shift]] : [];
}).sort(([a], [b]) => a - b);

// How much of a light arrives at a point, from 0 to 1.
function reachOf(name: SourceName, x: number, y: number) {
  if (name === 'window') return beamsIn(Math.floor(y)).some(([from, to]) => x + 0.5 > from && x + 0.5 < to) ? 1 : 0;
  const lamp = LAMPS.find(l => l.name === name);
  return lamp ? Math.min(1, 1.4 * Math.max(0, 1 - Math.hypot(x - lamp.x, y - lamp.y) / lamp.radius)) : 1;
}

type Mask = Uint8Array; // 1 where there is shadow, row by row

function fill(mask: Mask, { x, y, w, h }: Box, top: number, bottom: number) {
  const left = Math.max(0, Math.round(x)), right = Math.min(WORLD_W, Math.round(x + w));
  if (right <= left) return;
  for (let py = Math.max(top, Math.round(y)); py < Math.min(bottom, Math.round(y + h)); py++) {
    mask.fill(1, py * WORLD_W + left, py * WORLD_W + right);
  }
}

function maskFor(name: SourceName, clock: ClockId): Mask {
  const mask = new Uint8Array(WORLD_W * WORLD_H);
  const near = NEAR[name as LightName];
  for (const { name: thing, x, y } of THINGS) {
    if (thing === name) continue; // a lamp doesn't stand in its own light
    for (const { on, from = 0, to } of CASTERS[thing] ?? []) for (let height = from; height <= to; height++) {
      const box = { ...on, x: x + on.x, y: y + on.y };
      if (near) {
        if (height >= near.height) break; // the shadow already goes on beyond the light
        const grow = near.height / (near.height - height);
        fill(mask, { x: near.x + (box.x - near.x) * grow, y: near.y + (box.y - near.y) * grow, w: box.w * grow, h: box.h * grow }, WALL, WORLD_H);
      } else {
        const { dx, dy } = FAR[name as keyof typeof FAR];
        fill(mask, { ...box, x: box.x + Math.round(height * dx), y: box.y + Math.round(height * dy) }, WALL, WORLD_H);
      }
    }
  }
  for (const box of WALL_SHADOWS[name] ?? []) fill(mask, box, 0, WALL);
  if (name === 'ceiling') {
    // Any time will do for the clock's outline.
    paintClock((color, x, y, w, h) => { if (!color.startsWith('rgba')) fill(mask, { x, y: y + 2, w, h }, 0, WALL); },
      clock, CLOCK_X, CLOCK_Y, new Date(2026, 0, 1, 10, 10), 0);
  }
  return mask;
}

const masks = new Map<string, Mask>();
function maskOf(name: SourceName, clock: ClockId) {
  const key = `${name} ${clock}`;
  let mask = masks.get(key);
  if (!mask) masks.set(key, mask = maskFor(name, clock));
  return mask;
}

const colorOf = (alpha: number) => `rgba(38,20,48,${alpha.toFixed(3)})`;
type Run = [color: string, x: number, y: number, w: number];
let last: { key: string; dark: Float32Array; runs: Run[] } | null = null;

// The shadows of everything that doesn't move, worked out again only when a light changes.
function still(clock: ClockId, sources: Source[]) {
  const key = clock + JSON.stringify(sources);
  if (last?.key === key) return last;
  const dark = new Float32Array(WORLD_W * WORLD_H), runs: Run[] = [];
  for (const { name, alpha } of sources) {
    const mask = maskOf(name, clock);
    mask.forEach((shaded, i) => {
      if (shaded) dark[i] = Math.max(dark[i], Math.round(alpha * reachOf(name, i % WORLD_W, Math.floor(i / WORLD_W)) * 50) / 50);
    });
  }
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W;) {
    const start = x, alpha = dark[y * WORLD_W + x];
    while (x < WORLD_W && dark[y * WORLD_W + x] === alpha) x++;
    if (alpha > 0) runs.push([colorOf(alpha), start, y, x - start]);
  }
  return last = { key, dark, runs };
}

export function paintShadows(rect: Rect, clock: ClockId, sources: Source[]) {
  for (const [color, x, y, w] of still(clock, sources).runs) rect(color, x, y, w, 1);
}

// Someone who stands with the middle of their feet at (x, y), which need not be whole pixels.
export interface Standing { x: number; y: number; wide: number; high: number }
const LONGEST = 16;

// Where the shadow of someone's head falls, from their feet.
function tipOf(name: SourceName, { x, y, high }: Standing) {
  const near = NEAR[name as LightName];
  if (!near) {
    const { dx, dy } = FAR[name as keyof typeof FAR];
    return { dx: dx * high, dy: dy * high };
  }
  const away = Math.hypot(x - near.x, y - near.y) || 1;
  const long = near.height > high ? Math.min(LONGEST, away * high / (near.height - high)) : LONGEST;
  return { dx: (x - near.x) / away * long, dy: (y - near.y) / away * long };
}

// An oval at the feet, drawn out to the tip, as rows.
function rowsOf(wide: number, { dx, dy }: { dx: number; dy: number }) {
  const rows = new Map<number, [number, number]>(), steps = Math.ceil(Math.hypot(dx, dy)) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, half = wide / 2 * (1 - 0.25 * t);
    for (let row = -2; row < 2; row++) {
      const across = half * Math.sqrt(1 - ((row + 0.5) / 2.3) ** 2), y = row + Math.round(dy * t);
      const left = Math.round(dx * t - across), right = Math.round(dx * t + across), [l, r] = rows.get(y) ?? [left, right];
      rows.set(y, [Math.min(l, left), Math.max(r, right)]);
    }
  }
  return [...rows].map(([y, [left, right]]) => ({ x: left, y, w: right - left }));
}

// On the floor, only where the furniture doesn't cast a shadow already.
export function paintStanding(rect: Rect, standing: Standing, clock: ClockId, sources: Source[]) {
  const { dark } = still(clock, sources);
  for (const { name, alpha: full } of sources) {
    // Feet beside a beam can still have their shadow in it, so that is cut out below.
    const alpha = name === 'window' ? full : full * reachOf(name, standing.x, standing.y);
    if (alpha < 0.02) continue;
    const color = colorOf(alpha);
    for (const row of rowsOf(standing.wide, tipOf(name, standing))) {
      const left = Math.max(0, standing.x + row.x), right = Math.min(WORLD_W, standing.x + row.x + row.w);
      const top = Math.max(WALL, standing.y + row.y), bottom = Math.min(WORLD_H, standing.y + row.y + 1);
      for (let y = top; y < bottom; y = Math.floor(y) + 1) {
        const line = Math.floor(y) * WORLD_W, height = Math.min(bottom, Math.floor(y) + 1) - y;
        for (const [from, to] of name === 'window' ? beamsIn(Math.floor(y)) : [[left, right]]) {
          const end = Math.min(right, to);
          let start: number | null = null;
          for (let x = Math.max(left, from); x < end; x = Math.floor(x) + 1) {
            if (dark[line + Math.floor(x)] < alpha / 2) start ??= x;
            else if (start !== null) {
              rect(color, start, y, Math.floor(x) - start, height);
              start = null;
            }
          }
          if (start !== null && end > start) rect(color, start, y, end - start, height);
        }
      }
    }
  }
}

// On top of furniture, such as a cat on the bed: just a small one below, as nothing says how far it is to the edge.
export function paintPerched(rect: Rect, { x, y, wide }: Standing, sources: Source[]) {
  const alpha = Math.max(0, ...sources.map(s => s.alpha * reachOf(s.name, x, y)));
  if (alpha >= 0.02) rect(colorOf(alpha), x - wide / 2, y - 1, wide, 2);
}
