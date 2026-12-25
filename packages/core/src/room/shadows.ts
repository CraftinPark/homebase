import { paintClock, type ClockId } from './clocks';
import { CLOCK_X, CLOCK_Y, WINDOW_X, WINDOW_Y } from './light';
import type { Rect } from './sprites';
import { THINGS, TILE, WALL_ROWS, WORLD_H, WORLD_W, type ThingName } from './world';

// Soft shadows, for light from high up in the room: on the floor they lie under and around an object, and on the wall
// beside and below it.
interface Area { x: number; y: number; w: number; h: number }
interface Shadow { alpha: number; reach: number; areas: Area[] } // full strength in `areas`, gone `reach` pixels away

const WALL = WALL_ROWS * TILE;
const STEPS = 12; // so that neighboring pixels are often equally dark

// Where each object stands on the floor, from the top left pixel of its tiles.
const FOOTPRINTS: Partial<Record<ThingName, Area>> = {
  shelf: { x: 0, y: 0, w: 48, h: 15 },
  booktable: { x: 1, y: 0, w: 30, h: 14 },
  desk: { x: 1, y: 0, w: 46, h: 14 },
  lamp: { x: 4, y: 12, w: 8, h: 2 },
  bedlamp: { x: 4, y: 6, w: 13, h: 10 },
  bed: { x: 0, y: 0, w: 47, h: 30 },
  fridge: { x: 4, y: 0, w: 24, h: 14 },
  music: { x: 9, y: 18, w: 22, h: 13 },
};

const FLOOR_SHADOW: Shadow = {
  alpha: 0.36, reach: 6,
  areas: THINGS.flatMap(({ name, col, row }) => {
    const area = FOOTPRINTS[name];
    return area ? [{ ...area, x: col * TILE + area.x, y: row * TILE + area.y }] : [];
  }),
};
// Lower than the objects themselves, because the light is above them.
const WALL_SHADOWS: Shadow[] = [
  { alpha: 0.26, reach: 6, areas: [
    { x: 0, y: 24, w: 48, h: 24 }, // bookcase
    { x: 48, y: 46, w: 32, h: 2 }, // book table
    { x: 144, y: 46, w: 48, h: 2 }, // desk
    { x: 195, y: 29, w: 26, h: 19 }, // fridge
    { x: WINDOW_X - 1, y: WINDOW_Y + 31, w: 46, h: 1 }, // window sill
  ] },
  { alpha: 0.26, reach: 3, areas: [{ x: 230, y: 31, w: 4, h: 4 }] }, // switch
];

type Run = [color: string, x: number, y: number, w: number];

// The shadows between two heights, as rows of equally dark pixels. Where they meet, the darkest one counts.
function runsOf(shadows: Shadow[], top: number, bottom: number): Run[] {
  const runs: Run[] = [];
  for (let y = top; y < bottom; y++) {
    // Only the areas near this row matter.
    const near = shadows.flatMap(({ alpha, reach, areas }) => areas.flatMap(area => {
      const dy = Math.max(area.y - y, 0, y - (area.y + area.h - 1));
      return dy < reach ? [{ alpha, reach, dy, left: area.x, right: area.x + area.w - 1 }] : [];
    }));
    const darkness = (x: number) => {
      let darkest = 0;
      for (const { alpha, reach, dy, left, right } of near) {
        const away = Math.hypot(Math.max(left - x, 0, x - right), dy);
        if (away < reach) darkest = Math.max(darkest, alpha * Math.round((1 - away / reach) ** 1.5 * STEPS) / STEPS);
      }
      return darkest;
    };
    let start = 0, dark = darkness(0);
    for (let x = 1; x <= WORLD_W; x++) {
      const next = x < WORLD_W ? darkness(x) : -1;
      if (next === dark) continue;
      if (dark > 0) runs.push([`rgba(20,16,30,${dark.toFixed(3)})`, start, y, x - start]);
      start = x;
      dark = next;
    }
  }
  return runs;
}

// They only depend on the clock, so they are worked out once for each.
const painted = new Map<ClockId, Run[]>();
let floor: Run[] | null = null;

export function paintShadows(rect: Rect, clock: ClockId) {
  floor ??= runsOf([FLOOR_SHADOW], WALL, WORLD_H);
  let wall = painted.get(clock);
  if (!wall) {
    const areas: Area[] = [];
    paintClock((color, x, y, w, h) => { if (!color.startsWith('rgba')) areas.push({ x, y: y + 2, w, h }); },
      clock, CLOCK_X, CLOCK_Y, new Date(2026, 0, 1, 10, 10), 0);
    wall = runsOf([...WALL_SHADOWS, { alpha: 0.26, reach: 4, areas }], 0, WALL);
    painted.set(clock, wall);
  }
  for (const [color, x, y, w] of [...wall, ...floor]) rect(color, x, y, w, 1);
}
