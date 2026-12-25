import { coverOf } from '../weather';
import { paintClock, type ClockId } from './clocks';
import { CLOCK_X, CLOCK_Y, WINDOW_X, WINDOW_Y, type Lights, type Sky } from './light';
import type { Rect } from './sprites';
import { THINGS, TILE, WALL_ROWS, WORLD_H, WORLD_W, type ThingName } from './world';

// Shadows that things cast, all in the direction of the light from the window: toward the viewer and a little to the
// left. They have one tone and a clear edge, are longer for higher things, and don't add up where they meet.
const LEFT = 0.14, DOWN = 0.28; // how far a shadow goes for each pixel of height
const WALL = WALL_ROWS * TILE;

interface Box { x: number; y: number; w: number; h: number }
// Something from `from` to `to` pixels over the floor, above the area `on`.
interface Caster { on: Box; from?: number; to: number }

// From the top left pixel of an object's tiles.
const CASTERS: Partial<Record<ThingName, Caster[]>> = {
  shelf: [{ on: { x: 0, y: 0, w: 48, h: 15 }, to: 34 }],
  booktable: [{ on: { x: 0, y: 0, w: 32, h: 14 }, to: 13 }],
  desk: [{ on: { x: 0, y: 0, w: 48, h: 14 }, to: 13 }],
  // Its foot, its pole and its shade.
  lamp: [
    { on: { x: 4, y: 12, w: 8, h: 2 }, to: 2 }, { on: { x: 7, y: 12, w: 2, h: 1 }, to: 36 },
    { on: { x: 3, y: 10, w: 10, h: 5 }, from: 28, to: 36 }, { on: { x: 2, y: 11, w: 12, h: 3 }, from: 28, to: 36 },
  ],
  bed: [{ on: { x: 0, y: 0, w: 47, h: 30 }, to: 12 }],
  fridge: [{ on: { x: 3, y: 0, w: 26, h: 14 }, to: 34 }],
  music: [{ on: { x: 9, y: 17, w: 22, h: 13 }, to: 14 }],
};

// On the wall, where a shadow is as far away as the thing sticks out.
const WALL_SHADOWS: Box[] = [
  { x: 192, y: 25, w: 6, h: 23 }, // fridge
  { x: WINDOW_X - 3, y: WINDOW_Y + 31, w: 47, h: 3 }, // window sill
  { x: 229, y: 29, w: 4, h: 7 }, // switch
];

type Mask = Uint8Array; // 1 where there is shadow, row by row

function fill(mask: Mask, { x, y, w, h }: Box, top: number, bottom: number) {
  for (let py = Math.max(top, y); py < Math.min(bottom, y + h); py++) {
    mask.fill(1, py * WORLD_W + Math.max(0, x), py * WORLD_W + Math.max(0, Math.min(WORLD_W, x + w)));
  }
}

function floorShadows(): Mask {
  const mask = new Uint8Array(WORLD_W * WORLD_H);
  for (const { name, col, row } of THINGS) for (const { on, from = 0, to } of CASTERS[name] ?? []) {
    for (let height = from; height <= to; height++) {
      fill(mask, { ...on, x: col * TILE + on.x - Math.round(height * LEFT), y: row * TILE + on.y + Math.round(height * DOWN) }, WALL, WORLD_H);
    }
  }
  return mask;
}

function addWallShadows(mask: Mask, clock: ClockId) {
  for (const box of WALL_SHADOWS) fill(mask, box, 0, WALL);
  // Any time will do for the clock's outline.
  paintClock((color, x, y, w, h) => { if (!color.startsWith('rgba')) fill(mask, { x: x - 1, y: y + 2, w, h }, 0, WALL); },
    clock, CLOCK_X, CLOCK_Y, new Date(2026, 0, 1, 10, 10), 0);
}

// They only depend on the clock, so they are worked out once for each.
const masks = new Map<ClockId, Mask>();
function maskOf(clock: ClockId) {
  let mask = masks.get(clock);
  if (!mask) {
    mask = floorShadows();
    addWallShadows(mask, clock);
    masks.set(clock, mask);
  }
  return mask;
}

// The color of all shadows: clear in the sun and with the room light on, and faint under clouds and in the dark.
export function shadowColor(sky: Sky, lights: Lights) {
  const sun = (1 - sky.dark) * (1 - 0.55 * coverOf(sky.weather));
  return `rgba(38,20,48,${(0.14 + 0.16 * Math.max(sun, lights.ceiling ? 0.6 : 0)).toFixed(3)})`;
}

export function paintShadows(rect: Rect, clock: ClockId, color: string) {
  const mask = maskOf(clock);
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      if (!mask[y * WORLD_W + x]) continue;
      const start = x;
      while (x < WORLD_W && mask[y * WORLD_W + x]) x++;
      rect(color, start, y, x - start, 1);
    }
  }
}

// The shadow of someone who stands with the middle of their feet at (x, y), which need not be whole pixels.
export interface Standing { x: number; y: number; wide: number; high: number }

// Rows of an oval that leans the way the light falls.
function rowsOf({ wide, high }: Standing) {
  const long = Math.round(high * DOWN) + 3;
  return Array.from({ length: long }, (_, i) => {
    const across = Math.max(1, Math.round(wide / 2 * Math.sqrt(1 - ((i + 0.5) / long * 2 - 1) ** 2 * 0.8)));
    return { x: -across - Math.round(Math.max(0, i - 2) * LEFT / DOWN), y: i - 2, w: across * 2 };
  });
}

// On the floor, only where the furniture doesn't cast a shadow already.
export function paintStanding(rect: Rect, standing: Standing, clock: ClockId, color: string) {
  const mask = maskOf(clock);
  for (const row of rowsOf(standing)) {
    const left = Math.max(0, standing.x + row.x), right = Math.min(WORLD_W, standing.x + row.x + row.w);
    const top = Math.max(WALL, standing.y + row.y), bottom = Math.min(WORLD_H, standing.y + row.y + 1);
    for (let y = top; y < bottom; y = Math.floor(y) + 1) {
      const line = Math.floor(y) * WORLD_W, height = Math.min(bottom, Math.floor(y) + 1) - y;
      let start: number | null = null;
      for (let x = left; x < right; x = Math.floor(x) + 1) {
        if (!mask[line + Math.floor(x)]) start ??= x;
        else if (start !== null) {
          rect(color, start, y, Math.floor(x) - start, height);
          start = null;
        }
      }
      if (start !== null && right > start) rect(color, start, y, right - start, height);
    }
  }
}

// On top of furniture, such as a cat on the bed: just a small one, as nothing says how far it is to the edge.
export function paintPerched(rect: Rect, { x, y, wide }: Standing, color: string) {
  rect(color, x - wide / 2 - 1, y - 1, wide, 2);
}
