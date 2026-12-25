import type { Use } from '../pages';

export const TILE = 16;
export const WALL_ROWS = 3; // rows 0 to 2 are the back wall, the rest is floor
export const ROWS = 11;
export const COLS = 15;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIR_NAMES = Object.keys(DIRS) as Dir[];

export const START: [number, number] = [7, 7]; // where the hero is at first

export type ThingName =
  | 'shelf' | 'booktable' | 'desk' | 'desklamp' | 'bedlamp' | 'lamp' | 'switch' | 'bed' | 'fridge' | 'music' | 'bowls';

// Furniture on floor tiles. `reach` is how many tiles above its footprint a tap still counts.
// `opens` is what using it opens.
export interface Thing {
  name: ThingName; col: number; row: number; w: number; h: number; reach: number; opens?: Use;
}

export const THINGS: Thing[] = [
  { name: 'shelf', col: 0, row: 3, w: 3, h: 1, reach: 3, opens: 'books' },
  { name: 'booktable', col: 3, row: 3, w: 2, h: 1, reach: 1, opens: 'books' },

  { name: 'desk', col: 9, row: 3, w: 2, h: 1, reach: 1 }, // drawn a tile wider, under its lamp
  { name: 'desklamp', col: 11, row: 3, w: 1, h: 1, reach: 2, opens: 'desklamp' },
  { name: 'lamp', col: 14, row: 7, w: 1, h: 1, reach: 2, opens: 'lamp' },
  { name: 'bedlamp', col: 0, row: 5, w: 1, h: 1, reach: 1, opens: 'bedlamp' }, // on a nightstand
  { name: 'bed', col: 0, row: 6, w: 3, h: 2, reach: 0 },
  // On the wall beside the fridge.
  { name: 'switch', col: 14, row: 2, w: 1, h: 1, reach: 1, opens: 'ceiling' },
  { name: 'fridge', col: 12, row: 3, w: 2, h: 1, reach: 2, opens: 'health' },
  // Two tiles deep, because the hero would be hidden right behind it.
  { name: 'music', col: 13, row: 9, w: 2, h: 2, reach: 0, opens: 'music' },
  { name: 'bowls', col: 0, row: 9, w: 1, h: 2, reach: 0 }, // for the pets; where they stand is in pets/places.ts
];

export const thingAt = (c: number, r: number, tap = false) =>
  THINGS.find(o => c >= o.col && c < o.col + o.w && r >= o.row - (tap ? o.reach : 0) && r < o.row + o.h);

export const walkable = (c: number, r: number) =>
  c >= 0 && c < COLS && r >= WALL_ROWS && r < ROWS && !thingAt(c, r);

// The direction from a tile to a thing right next to it.
export const dirTo = (c: number, r: number, thing: Thing) =>
  DIR_NAMES.find(d => thingAt(c + DIRS[d][0], r + DIRS[d][1]) === thing);

// The shortest way to a tile for which isGoal is true, or null.
export function findPath(
  col: number, row: number, isGoal: (c: number, r: number) => boolean, isFree: (c: number, r: number) => boolean = walkable,
): Dir[] | null {
  const seen = new Set([`${col},${row}`]);
  const queue: { c: number; r: number; path: Dir[] }[] = [{ c: col, r: row, path: [] }];
  for (const { c, r, path } of queue) {
    if (isGoal(c, r)) return path;
    for (const dir of DIR_NAMES) {
      const nc = c + DIRS[dir][0], nr = r + DIRS[dir][1];
      const key = `${nc},${nr}`;
      if (seen.has(key) || !isFree(nc, nr)) continue;
      seen.add(key);
      queue.push({ c: nc, r: nr, path: [...path, dir] });
    }
  }
  return null;
}
